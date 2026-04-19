import { H3Connection } from "../core/Connection";
import { MigrationSimulator } from "../simulators/Migration";
import { FloodSimulator } from "../simulators/Flood";
import { TestConfig, WorkerStats } from "../types";

interface WorkerInitData {
  workerId: number;
  config: TestConfig;
}

interface StartMessage {
  type: "start";
  duration: number;
  concurrency: number;
}

interface StopMessage {
  type: "stop";
}

type WorkerMessage = StartMessage | StopMessage | { type: "init"; data: WorkerInitData };

let connections: H3Connection[] = [];
let isRunning = false;
let workerId = 0;
let config: TestConfig;
let stats: WorkerStats = {
  requestsSent: 0,
  datagramsSent: 0,
  errors: 0,
  latencies: [],
  migrationsPerformed: 0
};

async function createConnection(target: string, id: string): Promise<H3Connection> {
  const conn = new H3Connection(target, {
    connectionId: id,
    enableMigration: config.enableMigration
  });
  await conn.initialize();
  return conn;
}

async function startTest(duration: number, concurrency: number): Promise<void> {
  isRunning = true;
  const startTime = Date.now();
  const endTime = startTime + (duration * 1000);
  
  const flooders: FloodSimulator[] = [];
  
  for (let i = 0; i < concurrency; i++) {
    try {
      const conn = await createConnection(config.target, `${workerId}-${i}`);
      connections.push(conn);
      
      if (config.enableMigration) {
        const migrator = new MigrationSimulator(conn);
        migrator.startRandomMigration(30000);
        migrator.on("migration", () => {
          stats.migrationsPerformed++;
        });
      }
      
      const flooder = new FloodSimulator(conn, {
        streamsPerConnection: config.streamsPerConnection,
        datagramRate: config.datagramRate / (config.workerCount || 1)
      });
      
      flooder.on("stats", (stat: any) => {
        stats.requestsSent += stat.requests;
        stats.datagramsSent += stat.datagrams;
        if (stat.latency) {
          stats.latencies.push(stat.latency);
        }
      });
      
      flooder.on("error", () => {
        stats.errors++;
      });
      
      flooder.start();
      flooders.push(flooder);
      
    } catch (err) {
      stats.errors++;
    }
  }
  
  while (isRunning && Date.now() < endTime) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (process.send) {
      process.send({
        type: "stats",
        data: {
          requestsSent: stats.requestsSent,
          datagramsSent: stats.datagramsSent,
          errors: stats.errors,
          latencies: stats.latencies.slice(-100),
          migrationsPerformed: stats.migrationsPerformed
        }
      });
    }
  }
  
  for (const flooder of flooders) {
    flooder.stop();
  }
  
  await cleanup();
  
  if (process.send) {
    process.send({
      type: "complete",
      data: stats
    });
  }
}

async function cleanup(): Promise<void> {
  isRunning = false;
  for (const conn of connections) {
    await conn.close();
  }
  connections = [];
}

process.on("message", async (message: WorkerMessage) => {
  switch(message.type) {
    case "init":
      workerId = message.data.workerId;
      config = message.data.config;
      if (process.send) {
        process.send({ type: "ready" });
      }
      break;
      
    case "start":
      await startTest(message.duration, message.concurrency);
      break;
      
    case "stop":
      await cleanup();
      process.exit(0);
      break;
  }
});