"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemMonitor = void 0;
const systeminformation_1 = __importDefault(require("systeminformation"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class SystemMonitor {
    constructor() {
        this.stats = [];
        this.isRunning = false;
        this.interval = null;
        this.peakUsage = {
            cpu: 0,
            memory: 0,
            udpBuffer: 0
        };
    }
    start(intervalMs = 1000) {
        this.isRunning = true;
        this.interval = setInterval(async () => {
            await this.collectStats();
        }, intervalMs);
    }
    async collectStats() {
        try {
            const currentLoad = await systeminformation_1.default.currentLoad();
            const mem = await systeminformation_1.default.mem();
            const network = await systeminformation_1.default.networkStats();
            const stats = {
                timestamp: Date.now(),
                cpu: currentLoad.currentLoad,
                memory: (mem.active / mem.total) * 100,
                memoryUsedMb: mem.active / 1024 / 1024,
                networkRx: network[0] ? network[0].rx_sec : 0,
                networkTx: network[0] ? network[0].tx_sec : 0
            };
            if (stats.cpu > this.peakUsage.cpu)
                this.peakUsage.cpu = stats.cpu;
            if (stats.memory > this.peakUsage.memory)
                this.peakUsage.memory = stats.memory;
            this.stats.push(stats);
            if (this.stats.length > 3600) {
                this.stats.shift();
            }
        }
        catch (err) {
            console.error("Failed to collect system stats:", err);
        }
    }
    async getUdpBufferSize() {
        try {
            const { stdout } = await execAsync("sysctl net.core.rmem_max");
            const match = stdout.match(/\d+/);
            const size = match ? parseInt(match[0]) : 212992;
            this.peakUsage.udpBuffer = size;
            return size;
        }
        catch {
            return 212992;
        }
    }
    suggestUdpBufferOptimization() {
        const current = this.peakUsage.udpBuffer;
        if (current < 26214400) {
            return {
                needsOptimization: true,
                command: "sudo sysctl -w net.core.rmem_max=26214400 && sudo sysctl -w net.core.wmem_max=26214400",
                message: "UDP buffer is too small for optimal HTTP/3 load testing"
            };
        }
        return {
            needsOptimization: false,
            command: "",
            message: "UDP buffer is optimal"
        };
    }
    getStats() {
        return this.stats[this.stats.length - 1] || null;
    }
    getHistory() {
        return [...this.stats];
    }
    getPeakUsage() {
        return { ...this.peakUsage };
    }
    stop() {
        this.isRunning = false;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }
}
exports.SystemMonitor = SystemMonitor;
//# sourceMappingURL=System.js.map