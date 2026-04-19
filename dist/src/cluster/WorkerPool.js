"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkerPool = void 0;
const child_process_1 = require("child_process");
const path = __importStar(require("path"));
const os = __importStar(require("os"));
class WorkerPool {
    constructor(options) {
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
    async initialize() {
        const isDev = process.env.NODE_ENV !== "production";
        const workerPath = isDev
            ? path.join(__dirname, "TaskDistributor.ts")
            : path.join(__dirname, "TaskDistributor.js");
        for (let i = 0; i < this.workerCount; i++) {
            const worker = (0, child_process_1.fork)(workerPath, [], {
                execArgv: isDev ? ["-r", "ts-node/register"] : []
            });
            worker.on("message", (msg) => this.handleMessage(i, msg));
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
    waitForWorkerReady(workerId, worker) {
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
    handleMessage(workerId, message) {
        switch (message.type) {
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
    async run(duration) {
        const promises = this.workers.map((worker, idx) => {
            return new Promise((resolve) => {
                const concurrencyPerWorker = Math.ceil(this.config.concurrency / this.workerCount);
                worker.send({
                    type: "start",
                    duration: duration,
                    concurrency: concurrencyPerWorker
                });
                const handler = (msg) => {
                    if (msg.type === "complete") {
                        worker.off("message", handler);
                        resolve(msg.data);
                    }
                };
                worker.on("message", handler);
            });
        });
        return Promise.all(promises);
    }
    getActiveCount() {
        let count = 0;
        for (const [id, active] of this.activeWorkers) {
            if (active)
                count++;
        }
        return count;
    }
    shutdown() {
        this.workers.forEach(worker => {
            worker.send({ type: "stop" });
            worker.kill();
        });
        this.workers = [];
        this.activeWorkers.clear();
        this.readyCallbacks.clear();
    }
}
exports.WorkerPool = WorkerPool;
//# sourceMappingURL=WorkerPool.js.map