import { EventEmitter } from "events";
import { TestConfig, TestReport } from "../types";
export declare class H3Tester extends EventEmitter {
    private config;
    private analytics;
    private systemMonitor;
    private dashboard;
    private workerPool;
    private isRunning;
    private startTime;
    constructor(config: TestConfig);
    run(): Promise<TestReport>;
    private getStats;
    private generateReport;
    stop(): void;
}
//# sourceMappingURL=Engine.d.ts.map