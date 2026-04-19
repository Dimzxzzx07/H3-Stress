interface SystemStats {
    timestamp: number;
    cpu: number;
    memory: number;
    memoryUsedMb: number;
    networkRx: number;
    networkTx: number;
}
interface PeakUsage {
    cpu: number;
    memory: number;
    udpBuffer: number;
}
export declare class SystemMonitor {
    private stats;
    private isRunning;
    private interval;
    private peakUsage;
    constructor();
    start(intervalMs?: number): void;
    private collectStats;
    getUdpBufferSize(): Promise<number>;
    suggestUdpBufferOptimization(): {
        needsOptimization: boolean;
        command: string;
        message: string;
    };
    getStats(): SystemStats | null;
    getHistory(): SystemStats[];
    getPeakUsage(): PeakUsage;
    stop(): void;
}
export {};
//# sourceMappingURL=System.d.ts.map