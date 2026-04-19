import { TestConfig, WorkerStats } from "../types";
interface WorkerPoolOptions {
    workerCount: number;
    config: TestConfig;
}
export declare class WorkerPool {
    private workerCount;
    private config;
    private workers;
    private activeWorkers;
    private globalStats;
    private readyCallbacks;
    constructor(options: WorkerPoolOptions);
    initialize(): Promise<void>;
    private waitForWorkerReady;
    private handleMessage;
    run(duration: number): Promise<WorkerStats[]>;
    getActiveCount(): number;
    shutdown(): void;
}
export {};
//# sourceMappingURL=WorkerPool.d.ts.map