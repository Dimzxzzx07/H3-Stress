"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.H3Tester = void 0;
const WorkerPool_1 = require("../cluster/WorkerPool");
const Analytics_1 = require("../monitor/Analytics");
const System_1 = require("../monitor/System");
const DashboardSimple_1 = require("../ui/DashboardSimple");
const events_1 = require("events");
class H3Tester extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.config = config;
        this.analytics = new Analytics_1.Analytics();
        this.systemMonitor = new System_1.SystemMonitor();
        this.dashboard = new DashboardSimple_1.Dashboard();
        this.workerPool = null;
        this.isRunning = false;
        this.startTime = null;
    }
    async run() {
        this.isRunning = true;
        this.startTime = Date.now();
        this.analytics.start();
        this.systemMonitor.start();
        this.dashboard.start();
        const udpSize = await this.systemMonitor.getUdpBufferSize();
        const optimization = this.systemMonitor.suggestUdpBufferOptimization();
        if (optimization.needsOptimization) {
            console.log(`\n[WARNING] ${optimization.message}`);
            console.log(`[INFO] Run: ${optimization.command}\n`);
        }
        this.workerPool = new WorkerPool_1.WorkerPool({
            workerCount: this.config.workerCount,
            config: this.config
        });
        await this.workerPool.initialize();
        const statsInterval = setInterval(() => {
            const stats = this.getStats();
            this.dashboard.update(stats);
            this.emit("stats", stats);
        }, 1000);
        await this.workerPool.run(this.config.duration);
        clearInterval(statsInterval);
        const finalReport = await this.generateReport();
        this.stop();
        return finalReport;
    }
    getStats() {
        return {
            latency: this.analytics.getLatencyPercentiles(),
            throughput: this.analytics.getThroughput(),
            packetLoss: this.analytics.getPacketLoss(),
            activeConnections: this.workerPool ? this.workerPool.getActiveCount() : 0,
            datagramsSent: this.analytics.getDatagramCount(),
            streamsActive: this.analytics.getActiveStreams(),
            system: this.systemMonitor.getStats() || { cpu: 0, memory: 0 }
        };
    }
    async generateReport() {
        const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 0;
        const percentiles = this.analytics.getLatencyPercentiles();
        return {
            duration,
            totalRequests: this.analytics.getTotalRequests(),
            totalDatagrams: this.analytics.getDatagramCount(),
            successRate: this.analytics.getSuccessRate(),
            latency: {
                p50: percentiles.p50,
                p95: percentiles.p95,
                p99: percentiles.p99,
                p999: percentiles.p999,
                avg: this.analytics.getAvgLatency(),
                min: this.analytics.getMinLatency(),
                max: this.analytics.getMaxLatency()
            },
            throughput: {
                requestsPerSecond: this.analytics.getRequestsPerSecond(),
                megabitsPerSecond: this.analytics.getMbps()
            },
            packetLoss: this.analytics.getPacketLoss(),
            connectionMigrations: this.analytics.getMigrationCount(),
            systemPeak: this.systemMonitor.getPeakUsage()
        };
    }
    stop() {
        this.isRunning = false;
        if (this.workerPool) {
            this.workerPool.shutdown();
        }
        this.analytics.stop();
        this.systemMonitor.stop();
        this.dashboard.stop();
    }
}
exports.H3Tester = H3Tester;
//# sourceMappingURL=Engine.js.map