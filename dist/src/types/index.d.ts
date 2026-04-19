export interface TestConfig {
    target: string;
    concurrency: number;
    duration: number;
    streamsPerConnection: number;
    datagramRate: number;
    enableMigration: boolean;
    workerCount: number;
}
export interface LatencyPercentiles {
    p50: number;
    p95: number;
    p99: number;
    p999: number;
    avg: number;
    min: number;
    max: number;
}
export interface ThroughputStats {
    requestsPerSecond: number;
    megabitsPerSecond: number;
}
export interface TestReport {
    duration: number;
    totalRequests: number;
    totalDatagrams: number;
    successRate: number;
    latency: LatencyPercentiles;
    throughput: ThroughputStats;
    packetLoss: number;
    connectionMigrations: number;
    systemPeak: {
        cpu: number;
        memory: number;
        udpBuffer: number;
    };
}
export interface WorkerStats {
    requestsSent: number;
    datagramsSent: number;
    errors: number;
    latencies: number[];
    migrationsPerformed: number;
}
export interface ConnectionStats {
    connectionId: string;
    activeStreams: number;
    migrationCount: number;
    bytesTransferred: number;
}
//# sourceMappingURL=index.d.ts.map