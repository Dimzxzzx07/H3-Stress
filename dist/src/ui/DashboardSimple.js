"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Dashboard = void 0;
const chalk_1 = __importDefault(require("chalk"));
class Dashboard {
    constructor() {
        this.isRunning = false;
        this.lastStats = null;
        this.interval = null;
        this.startTime = Date.now();
    }
    start() {
        this.isRunning = true;
        this.startTime = Date.now();
        console.clear();
        console.log(chalk_1.default.cyan.bold("                    H3-STRESS LOAD TESTER                          "));
        this.interval = setInterval(() => {
            if (this.lastStats) {
                this.render();
            }
        }, 500);
    }
    update(stats) {
        this.lastStats = stats;
    }
    render() {
        if (!this.lastStats)
            return;
        const stats = this.lastStats;
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        console.log(chalk_1.default.yellow("┌─────────────────────────────────────────────────────────────────┐"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.white.bold("  REAL-TIME METRICS") + " " + chalk_1.default.gray(`[${elapsed}s elapsed]`) + chalk_1.default.yellow("                               │"));
        console.log(chalk_1.default.yellow("├─────────────────────────────────────────────────────────────────┤"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Latency (p50/p95/p99):") + " " +
            chalk_1.default.green(`${stats.latency.p50.toFixed(2)}ms`) + " / " +
            chalk_1.default.yellow(`${stats.latency.p95.toFixed(2)}ms`) + " / " +
            chalk_1.default.red(`${stats.latency.p99.toFixed(2)}ms`) + " ".repeat(30) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Throughput:          ") + " " +
            chalk_1.default.white(`${stats.throughput.requestsPerSecond.toFixed(0)} req/s`) + " ".repeat(38) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Packet Loss:         ") + " " +
            this.getPacketLossColor(stats.packetLoss) + " ".repeat(39) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Active Connections:  ") + " " +
            chalk_1.default.white(`${stats.activeConnections}`) + " ".repeat(39) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Active Streams:      ") + " " +
            chalk_1.default.white(`${stats.streamsActive}`) + " ".repeat(39) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Datagrams Sent:      ") + " " +
            chalk_1.default.white(`${stats.datagramsSent.toLocaleString()}`) + " ".repeat(39) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("├─────────────────────────────────────────────────────────────────┤"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.magenta("  SYSTEM RESOURCES") + " ".repeat(57) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("├─────────────────────────────────────────────────────────────────┤"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  CPU Usage:           ") + " " +
            this.getCpuColor(stats.system.cpu) + " ".repeat(39) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("│") + chalk_1.default.cyan("  Memory Usage:        ") + " " +
            this.getMemoryColor(stats.system.memory) + " ".repeat(39) + chalk_1.default.yellow("│"));
        console.log(chalk_1.default.yellow("└─────────────────────────────────────────────────────────────────┘"));
        this.drawProgressBar(stats.system.cpu, "CPU");
        this.drawProgressBar(stats.system.memory, "MEM");
        console.log("");
    }
    getPacketLossColor(loss) {
        if (loss < 0.001)
            return chalk_1.default.green(`${(loss * 100).toFixed(3)}%`);
        if (loss < 0.01)
            return chalk_1.default.yellow(`${(loss * 100).toFixed(2)}%`);
        if (loss < 0.05)
            return chalk_1.default.red(`${(loss * 100).toFixed(2)}%`);
        return chalk_1.default.red.bold(`${(loss * 100).toFixed(2)}%`);
    }
    getCpuColor(cpu) {
        if (cpu < 50)
            return chalk_1.default.green(`${cpu.toFixed(1)}%`);
        if (cpu < 75)
            return chalk_1.default.yellow(`${cpu.toFixed(1)}%`);
        return chalk_1.default.red(`${cpu.toFixed(1)}%`);
    }
    getMemoryColor(memory) {
        if (memory < 50)
            return chalk_1.default.green(`${memory.toFixed(1)}%`);
        if (memory < 75)
            return chalk_1.default.yellow(`${memory.toFixed(1)}%`);
        return chalk_1.default.red(`${memory.toFixed(1)}%`);
    }
    drawProgressBar(value, label) {
        const width = 50;
        const filled = Math.floor((value / 100) * width);
        const empty = width - filled;
        const bar = "█".repeat(filled) + "░".repeat(empty);
        const color = value < 50 ? chalk_1.default.green : value < 75 ? chalk_1.default.yellow : chalk_1.default.red;
        console.log(chalk_1.default.gray(`  ${label}: [${color(bar)}] ${value.toFixed(1)}%`));
    }
    stop() {
        this.isRunning = false;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        console.log(chalk_1.default.yellow("\n[Dashboard] Stopped"));
    }
}
exports.Dashboard = Dashboard;
//# sourceMappingURL=DashboardSimple.js.map