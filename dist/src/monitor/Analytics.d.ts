export declare class Analytics {
    private histogram;
    private requestCount;
    private datagramCount;
    private errorCount;
    private migrationCount;
    private bytesReceived;
    private bytesSent;
    private startTime;
    private packetLossHistory;
    constructor();
    start(): void;
    recordLatency(latencyMs: number): void;
    recordRequest(): void;
    recordDatagram(): void;
    recordError(): void;
    recordMigration(): void;
    recordBytes(bytes: number): void;
    recordPacketLoss(lostPackets: number): void;
    getLatencyPercentiles(): {
        p50: number;
        p95: number;
        p99: number;
        p999: number;
    };
    getAvgLatency(): number;
    getMinLatency(): number;
    getMaxLatency(): number;
    getTotalRequests(): number;
    getDatagramCount(): number;
    getSuccessRate(): number;
    getThroughput(): {
        requestsPerSecond: number;
        datagramsPerSecond: number;
    };
    getRequestsPerSecond(): number;
    getMbps(): number;
    getPacketLoss(): number;
    getMigrationCount(): number;
    getActiveStreams(): number;
    stop(): void;
}
//# sourceMappingURL=Analytics.d.ts.map