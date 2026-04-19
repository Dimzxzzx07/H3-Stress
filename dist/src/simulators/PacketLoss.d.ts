import { EventEmitter } from "events";
export interface PacketLossConfig {
    lossRate: number;
    burstSize: number;
    correlation: number;
    delayVariation: number;
}
export interface PacketLossStats {
    totalPackets: number;
    lostPackets: number;
    burstLossEvents: number;
    currentLossRate: number;
}
export declare class PacketLossSimulator extends EventEmitter {
    private config;
    private stats;
    private isRunning;
    private randomGenerator;
    private lastLossState;
    private consecutiveLosses;
    constructor(config?: Partial<PacketLossConfig>);
    setRandomGenerator(generator: () => number): void;
    shouldDropPacket(): boolean;
    simulatePacketLoss<T>(packet: T): T | null;
    simulateBatchLoss<T>(packets: T[]): T[];
    private updateStats;
    getStats(): PacketLossStats;
    getConfig(): PacketLossConfig;
    updateConfig(newConfig: Partial<PacketLossConfig>): void;
    reset(): void;
    start(): void;
    stop(): void;
    calculateLossPattern(patternLength: number): boolean[];
}
//# sourceMappingURL=PacketLoss.d.ts.map