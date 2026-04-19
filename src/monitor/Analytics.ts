import { Histogram, build } from "hdr-histogram-js";

interface PacketLossRecord {
  timestamp: number;
  count: number;
}

export class Analytics {
  private histogram: Histogram;
  private requestCount: number;
  private datagramCount: number;
  private errorCount: number;
  private migrationCount: number;
  private bytesReceived: number;
  private bytesSent: number;
  private startTime: number | null;
  private packetLossHistory: PacketLossRecord[];

  constructor() {
    this.histogram = build();
    this.requestCount = 0;
    this.datagramCount = 0;
    this.errorCount = 0;
    this.migrationCount = 0;
    this.bytesReceived = 0;
    this.bytesSent = 0;
    this.startTime = null;
    this.packetLossHistory = [];
  }

  start(): void {
    this.startTime = Date.now();
  }

  recordLatency(latencyMs: number): void {
    this.histogram.recordValue(latencyMs);
  }

  recordRequest(): void {
    this.requestCount++;
  }

  recordDatagram(): void {
    this.datagramCount++;
  }

  recordError(): void {
    this.errorCount++;
  }

  recordMigration(): void {
    this.migrationCount++;
  }

  recordBytes(bytes: number): void {
    this.bytesSent += bytes;
  }

  recordPacketLoss(lostPackets: number): void {
    this.packetLossHistory.push({
      timestamp: Date.now(),
      count: lostPackets
    });
    
    if (this.packetLossHistory.length > 1000) {
      this.packetLossHistory.shift();
    }
  }

  getLatencyPercentiles(): { p50: number; p95: number; p99: number; p999: number } {
    const totalCount = this.histogram.totalCount;
    if (totalCount === 0) {
      return { p50: 0, p95: 0, p99: 0, p999: 0 };
    }
    
    return {
      p50: this.histogram.getValueAtPercentile(50),
      p95: this.histogram.getValueAtPercentile(95),
      p99: this.histogram.getValueAtPercentile(99),
      p999: this.histogram.getValueAtPercentile(99.9)
    };
  }

  getAvgLatency(): number {
    if (this.histogram.totalCount === 0) return 0;
    const sum = this.histogram.totalCount;
    let totalValue = 0;
    return this.histogram.getValueAtPercentile(50);
  }

  getMinLatency(): number {
    if (this.histogram.totalCount === 0) return 0;
    return this.histogram.getValueAtPercentile(0);
  }

  getMaxLatency(): number {
    if (this.histogram.totalCount === 0) return 0;
    return this.histogram.getValueAtPercentile(100);
  }

  getTotalRequests(): number {
    return this.requestCount;
  }

  getDatagramCount(): number {
    return this.datagramCount;
  }

  getSuccessRate(): number {
    const total = this.requestCount + this.errorCount;
    if (total === 0) return 1;
    return this.requestCount / total;
  }

  getThroughput(): { requestsPerSecond: number; datagramsPerSecond: number } {
    const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 1;
    if (duration === 0) return { requestsPerSecond: 0, datagramsPerSecond: 0 };
    return {
      requestsPerSecond: this.requestCount / duration,
      datagramsPerSecond: this.datagramCount / duration
    };
  }

  getRequestsPerSecond(): number {
    const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 1;
    return duration === 0 ? 0 : this.requestCount / duration;
  }

  getMbps(): number {
    const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 1;
    const bytesTotal = this.bytesSent + this.bytesReceived;
    const bitsTotal = bytesTotal * 8;
    const megabits = bitsTotal / 1000000;
    return duration === 0 ? 0 : megabits / duration;
  }

  getPacketLoss(): number {
    if (this.packetLossHistory.length === 0) return 0;
    const total = this.packetLossHistory.reduce((sum, p) => sum + p.count, 0);
    return total / this.packetLossHistory.length;
  }

  getMigrationCount(): number {
    return this.migrationCount;
  }

  getActiveStreams(): number {
    return Math.max(0, this.requestCount - this.errorCount);
  }

  stop(): void {
    this.startTime = null;
  }
}