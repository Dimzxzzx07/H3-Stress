import { H3Tester } from "../src/core/Engine";
import { MigrationSimulator } from "../src/simulators/Migration";
import { PacketLossSimulator } from "../src/simulators/PacketLoss";
import { H3Connection } from "../src/core/Connection";

async function advancedTestWithPacketLoss(): Promise<void> {
  console.log("Running advanced test with packet loss simulation...");
  
  const packetLoss = new PacketLossSimulator({
    lossRate: 0.05,
    burstSize: 3,
    correlation: 0.7,
    delayVariation: 50
  });
  
  packetLoss.on("packetLoss", (data) => {
    console.log(`Packet ${data.packetId} lost, consecutive: ${data.consecutiveLoss}`);
  });
  
  packetLoss.start();
  
  const tester = new H3Tester({
    target: "https://cloudflare-quic.com",
    concurrency: 50,
    duration: 20,
    streamsPerConnection: 10,
    datagramRate: 500,
    enableMigration: true,
    workerCount: 4
  });
  
  tester.on("stats", (stats) => {
    const lossRate = packetLoss.getStats().currentLossRate;
    console.log(`Current loss rate: ${(lossRate * 100).toFixed(2)}%`);
  });
  
  const report = await tester.run();
  
  packetLoss.stop();
  
  console.log("Advanced test complete:");
  console.log(`- Requests: ${report.totalRequests}`);
  console.log(`- p99 Latency: ${report.latency.p99.toFixed(2)}ms`);
  console.log(`- Throughput: ${report.throughput.requestsPerSecond.toFixed(2)} req/s`);
  console.log(`- Migrations: ${report.connectionMigrations}`);
}

async function customScenarioTest(): Promise<void> {
  console.log("Running custom scenario test...");
  
  const scenarios = [
    { duration: 10, concurrency: 10, name: "Warmup" },
    { duration: 20, concurrency: 50, name: "Ramp up" },
    { duration: 30, concurrency: 100, name: "Peak" },
    { duration: 10, concurrency: 10, name: "Cooldown" }
  ];
  
  for (const scenario of scenarios) {
    console.log(`Starting scenario: ${scenario.name}`);
    
    const tester = new H3Tester({
      target: "https://cloudflare-quic.com",
      concurrency: scenario.concurrency,
      duration: scenario.duration,
      streamsPerConnection: 20,
      datagramRate: 1000,
      enableMigration: true,
      workerCount: 4
    });
    
    const report = await tester.run();
    
    console.log(`Scenario ${scenario.name} results:`);
    console.log(`  Requests: ${report.totalRequests}`);
    console.log(`  p99: ${report.latency.p99.toFixed(2)}ms`);
    
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log("Custom scenario test complete!");
}

async function connectionMigrationStress(): Promise<void> {
  console.log("Running connection migration stress test...");
  
  const connections: H3Connection[] = [];
  const migrations: MigrationSimulator[] = [];
  
  for (let i = 0; i < 10; i++) {
    const conn = new H3Connection("https://cloudflare-quic.com", {
      connectionId: `stress-${i}`,
      enableMigration: true
    });
    
    await conn.initialize();
    connections.push(conn);
    
    const migrator = new MigrationSimulator(conn);
    migrator.startRandomMigration(2000);
    migrations.push(migrator);
    
    migrator.on("migration", (data) => {
      console.log(`Connection ${data.connectionId} migrated ${data.migrationCount} times`);
    });
  }
  
  await new Promise(resolve => setTimeout(resolve, 15000));
  
  for (const migrator of migrations) {
    migrator.stop();
  }
  
  for (const conn of connections) {
    await conn.close();
  }
  
  console.log("Connection migration stress test complete!");
}

async function runAdvancedExamples(): Promise<void> {
  try {
    await advancedTestWithPacketLoss();
    await customScenarioTest();
    await connectionMigrationStress();
    console.log("All advanced examples completed!");
  } catch (err) {
    console.error("Advanced example failed:", err);
  }
}

runAdvancedExamples();