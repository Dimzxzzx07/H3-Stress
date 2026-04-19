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

export class PacketLossSimulator extends EventEmitter {
  private config: PacketLossConfig;
  private stats: PacketLossStats;
  private isRunning: boolean;
  private randomGenerator: () => number;
  private lastLossState: boolean;
  private consecutiveLosses: number;

  constructor(config?: Partial<PacketLossConfig>) {
    super();
    this.config = {
      lossRate: config?.lossRate || 0.01,
      burstSize: config?.burstSize || 1,
      correlation: config?.correlation || 0.5,
      delayVariation: config?.delayVariation || 0
    };
    
    this.stats = {
      totalPackets: 0,
      lostPackets: 0,
      burstLossEvents: 0,
      currentLossRate: 0
    };
    
    this.isRunning = false;
    this.randomGenerator = Math.random;
    this.lastLossState = false;
    this.consecutiveLosses = 0;
  }

  setRandomGenerator(generator: () => number): void {
    this.randomGenerator = generator;
  }

  shouldDropPacket(): boolean {
    this.stats.totalPackets++;
    
    let drop = false;
    
    if (this.lastLossState && this.consecutiveLosses < this.config.burstSize) {
      const burstProbability = this.config.correlation;
      drop = this.randomGenerator() < burstProbability;
      
      if (drop) {
        this.consecutiveLosses++;
      } else {
        this.lastLossState = false;
        this.consecutiveLosses = 0;
      }
    } else {
      drop = this.randomGenerator() < this.config.lossRate;
      
      if (drop) {
        this.lastLossState = true;
        this.consecutiveLosses = 1;
        this.stats.burstLossEvents++;
      }
    }
    
    if (drop) {
      this.stats.lostPackets++;
      this.updateStats();
      this.emit("packetLoss", {
        packetId: this.stats.totalPackets,
        timestamp: Date.now(),
        consecutiveLoss: this.consecutiveLosses
      });
    }
    
    return drop;
  }

  simulatePacketLoss<T>(packet: T): T | null {
    if (this.shouldDropPacket()) {
      return null;
    }
    
    if (this.config.delayVariation > 0) {
      const delay = this.randomGenerator() * this.config.delayVariation;
      if (delay > 0) {
        this.emit("delayed", { packet, delay });
      }
    }
    
    return packet;
  }

  simulateBatchLoss<T>(packets: T[]): T[] {
    const result: T[] = [];
    
    for (const packet of packets) {
      const delivered = this.simulatePacketLoss(packet);
      if (delivered !== null) {
        result.push(delivered);
      }
    }
    
    return result;
  }

  private updateStats(): void {
    this.stats.currentLossRate = this.stats.lostPackets / this.stats.totalPackets;
  }

  getStats(): PacketLossStats {
    return { ...this.stats };
  }

  getConfig(): PacketLossConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<PacketLossConfig>): void {
    this.config = {
      ...this.config,
      ...newConfig
    };
  }

  reset(): void {
    this.stats = {
      totalPackets: 0,
      lostPackets: 0,
      burstLossEvents: 0,
      currentLossRate: 0
    };
    this.lastLossState = false;
    this.consecutiveLosses = 0;
  }

  start(): void {
    this.isRunning = true;
    this.emit("started", this.config);
  }

  stop(): void {
    this.isRunning = false;
    this.emit("stopped", this.getStats());
  }

  calculateLossPattern(patternLength: number): boolean[] {
    const pattern: boolean[] = [];
    let consecutive = 0;
    
    for (let i = 0; i < patternLength; i++) {
      let drop = false;
      
      if (consecutive > 0 && consecutive < this.config.burstSize) {
        drop = this.randomGenerator() < this.config.correlation;
        if (drop) {
          consecutive++;
        } else {
          consecutive = 0;
        }
      } else {
        drop = this.randomGenerator() < this.config.lossRate;
        if (drop) {
          consecutive = 1;
        }
      }
      
      pattern.push(drop);
    }
    
    return pattern;
  }
}