import { ChildProcess, fork } from "child_process";
import * as path from "path";
import * as os from "os";
import { TestConfig, WorkerStats } from "../types";

interface WorkerPoolOptions {
  workerCount: number;
  config: TestConfig;
}

interface WorkerMessage {
  type: string;
  data?: any;
}

export class WorkerPool {
  private workerCount: number;
  private config: TestConfig;
  private workers: ChildProcess[];
  private activeWorkers: Map<number, boolean>;
  private globalStats: WorkerStats;
  private readyCallbacks: Map<number, () => void>;

  constructor(options: WorkerPoolOptions) {
    this.workerCount = options.workerCount || os.cpus().length;
    this.config = options.config;
    this.workers = [];
    this.activeWorkers = new Map();
    this.globalStats = {
      requestsSent: 0,
      datagramsSent: 0,
      errors: 0,
      latencies: [],
      migrationsPerformed: 0
    };
    this.readyCallbacks = new Map();
  }

  async initialize(): Promise<void> {
    const isDev = process.env.NODE_ENV !== "production";
    const workerPath = isDev 
      ? path.join(__dirname, "TaskDistributor.ts")
      : path.join(__dirname, "TaskDistributor.js");
    
    for (let i = 0; i < this.workerCount; i++) {
      const worker = fork(workerPath, [], {
        execArgv: isDev ? ["-r", "ts-node/register"] : []
      });
      
      worker.on("message", (msg: WorkerMessage) => this.handleMessage(i, msg));
      worker.on("error", (err) => console.error(`Worker ${i} error:`, err));
      worker.on("exit", (code) => {
        if (code !== 0) {
          console.error(`Worker ${i} stopped with exit code ${code}`);
        }
      });
      
      this.workers.push(worker);
      this.activeWorkers.set(i, false);
      
      await this.waitForWorkerReady(i, worker);
    }
  }

  private waitForWorkerReady(workerId: number, worker: ChildProcess): Promise<void> {
    return new Promise((resolve) => {
      this.readyCallbacks.set(workerId, resolve);
      
      worker.send({
        type: "init",
        data: {
          workerId: workerId,
          config: this.config
        }
      });
    });
  }

  private handleMessage(workerId: number, message: WorkerMessage): void {
    switch(message.type) {
      case "ready":
        const callback = this.readyCallbacks.get(workerId);
        if (callback) {
          callback();
          this.readyCallbacks.delete(workerId);
        }
        this.activeWorkers.set(workerId, true);
        break;
        
      case "stats":
        if (message.data) {
          this.globalStats.requestsSent += message.data.requestsSent || 0;
          this.globalStats.datagramsSent += message.data.datagramsSent || 0;
          this.globalStats.errors += message.data.errors || 0;
          this.globalStats.migrationsPerformed += message.data.migrationsPerformed || 0;
          if (message.data.latencies) {
            this.globalStats.latencies.push(...message.data.latencies);
          }
        }
        break;
        
      case "complete":
        this.activeWorkers.set(workerId, false);
        break;
    }
  }

  async run(duration: number): Promise<WorkerStats[]> {
    const promises = this.workers.map((worker, idx) => {
      return new Promise<WorkerStats>((resolve) => {
        const concurrencyPerWorker = Math.ceil(this.config.concurrency / this.workerCount);
        
        worker.send({ 
          type: "start", 
          duration: duration,
          concurrency: concurrencyPerWorker
        });
        
        const handler = (msg: WorkerMessage) => {
          if (msg.type === "complete") {
            worker.off("message", handler);
            resolve(msg.data as WorkerStats);
          }
        };
        
        worker.on("message", handler);
      });
    });
    
    return Promise.all(promises);
  }

  getActiveCount(): number {
    let count = 0;
    for (const [id, active] of this.activeWorkers) {
      if (active) count++;
    }
    return count;
  }

  shutdown(): void {
    this.workers.forEach(worker => {
      worker.send({ type: "stop" });
      worker.kill();
    });
    this.workers = [];
    this.activeWorkers.clear();
    this.readyCallbacks.clear();
  }
}