interface DashboardStats {
    latency: {
        p50: number;
        p95: number;
        p99: number;
        p999: number;
    };
    throughput: {
        requestsPerSecond: number;
    };
    packetLoss: number;
    activeConnections: number;
    datagramsSent: number;
    streamsActive: number;
    system: {
        cpu: number;
        memory: number;
    };
}
export declare class Dashboard {
    private isRunning;
    private lastStats;
    private interval;
    private startTime;
    constructor();
    start(): void;
    update(stats: DashboardStats): void;
    private render;
    private getPacketLossColor;
    private getCpuColor;
    private getMemoryColor;
    private drawProgressBar;
    stop(): void;
}
export {};
//# sourceMappingURL=DashboardSimple.d.ts.map