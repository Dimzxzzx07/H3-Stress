"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Analytics = void 0;
const hdr_histogram_js_1 = require("hdr-histogram-js");
class Analytics {
    constructor() {
        this.histogram = (0, hdr_histogram_js_1.build)();
        this.requestCount = 0;
        this.datagramCount = 0;
        this.errorCount = 0;
        this.migrationCount = 0;
        this.bytesReceived = 0;
        this.bytesSent = 0;
        this.startTime = null;
        this.packetLossHistory = [];
    }
    start() {
        this.startTime = Date.now();
    }
    recordLatency(latencyMs) {
        this.histogram.recordValue(latencyMs);
    }
    recordRequest() {
        this.requestCount++;
    }
    recordDatagram() {
        this.datagramCount++;
    }
    recordError() {
        this.errorCount++;
    }
    recordMigration() {
        this.migrationCount++;
    }
    recordBytes(bytes) {
        this.bytesSent += bytes;
    }
    recordPacketLoss(lostPackets) {
        this.packetLossHistory.push({
            timestamp: Date.now(),
            count: lostPackets
        });
        if (this.packetLossHistory.length > 1000) {
            this.packetLossHistory.shift();
        }
    }
    getLatencyPercentiles() {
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
    getAvgLatency() {
        if (this.histogram.totalCount === 0)
            return 0;
        const sum = this.histogram.totalCount;
        let totalValue = 0;
        return this.histogram.getValueAtPercentile(50);
    }
    getMinLatency() {
        if (this.histogram.totalCount === 0)
            return 0;
        return this.histogram.getValueAtPercentile(0);
    }
    getMaxLatency() {
        if (this.histogram.totalCount === 0)
            return 0;
        return this.histogram.getValueAtPercentile(100);
    }
    getTotalRequests() {
        return this.requestCount;
    }
    getDatagramCount() {
        return this.datagramCount;
    }
    getSuccessRate() {
        const total = this.requestCount + this.errorCount;
        if (total === 0)
            return 1;
        return this.requestCount / total;
    }
    getThroughput() {
        const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 1;
        if (duration === 0)
            return { requestsPerSecond: 0, datagramsPerSecond: 0 };
        return {
            requestsPerSecond: this.requestCount / duration,
            datagramsPerSecond: this.datagramCount / duration
        };
    }
    getRequestsPerSecond() {
        const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 1;
        return duration === 0 ? 0 : this.requestCount / duration;
    }
    getMbps() {
        const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 1;
        const bytesTotal = this.bytesSent + this.bytesReceived;
        const bitsTotal = bytesTotal * 8;
        const megabits = bitsTotal / 1000000;
        return duration === 0 ? 0 : megabits / duration;
    }
    getPacketLoss() {
        if (this.packetLossHistory.length === 0)
            return 0;
        const total = this.packetLossHistory.reduce((sum, p) => sum + p.count, 0);
        return total / this.packetLossHistory.length;
    }
    getMigrationCount() {
        return this.migrationCount;
    }
    getActiveStreams() {
        return Math.max(0, this.requestCount - this.errorCount);
    }
    stop() {
        this.startTime = null;
    }
}
exports.Analytics = Analytics;
//# sourceMappingURL=Analytics.js.map