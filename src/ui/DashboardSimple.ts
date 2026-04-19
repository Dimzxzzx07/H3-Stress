import chalk from "chalk";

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

export class Dashboard {
  private isRunning: boolean;
  private lastStats: DashboardStats | null;
  private interval: NodeJS.Timeout | null;
  private startTime: number;

  constructor() {
    this.isRunning = false;
    this.lastStats = null;
    this.interval = null;
    this.startTime = Date.now();
  }

  start(): void {
    this.isRunning = true;
    this.startTime = Date.now();
    console.clear();

    console.log(chalk.cyan.bold("                    H3-STRESS LOAD TESTER                          "));
    
    this.interval = setInterval(() => {
      if (this.lastStats) {
        this.render();
      }
    }, 500);
  }

  update(stats: DashboardStats): void {
    this.lastStats = stats;
  }

  private render(): void {
    if (!this.lastStats) return;
    
    const stats = this.lastStats;
    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    
    console.log(chalk.yellow("┌─────────────────────────────────────────────────────────────────┐"));
    console.log(chalk.yellow("│") + chalk.white.bold("  REAL-TIME METRICS") + " " + chalk.gray(`[${elapsed}s elapsed]`) + chalk.yellow("                               │"));
    console.log(chalk.yellow("├─────────────────────────────────────────────────────────────────┤"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Latency (p50/p95/p99):") + " " + 
      chalk.green(`${stats.latency.p50.toFixed(2)}ms`) + " / " + 
      chalk.yellow(`${stats.latency.p95.toFixed(2)}ms`) + " / " + 
      chalk.red(`${stats.latency.p99.toFixed(2)}ms`) + " ".repeat(30) + chalk.yellow("│"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Throughput:          ") + " " + 
      chalk.white(`${stats.throughput.requestsPerSecond.toFixed(0)} req/s`) + " ".repeat(38) + chalk.yellow("│"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Packet Loss:         ") + " " + 
      this.getPacketLossColor(stats.packetLoss) + " ".repeat(39) + chalk.yellow("│"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Active Connections:  ") + " " + 
      chalk.white(`${stats.activeConnections}`) + " ".repeat(39) + chalk.yellow("│"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Active Streams:      ") + " " + 
      chalk.white(`${stats.streamsActive}`) + " ".repeat(39) + chalk.yellow("│"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Datagrams Sent:      ") + " " + 
      chalk.white(`${stats.datagramsSent.toLocaleString()}`) + " ".repeat(39) + chalk.yellow("│"));
    
    console.log(chalk.yellow("├─────────────────────────────────────────────────────────────────┤"));
    
    console.log(chalk.yellow("│") + chalk.magenta("  SYSTEM RESOURCES") + " ".repeat(57) + chalk.yellow("│"));
    console.log(chalk.yellow("├─────────────────────────────────────────────────────────────────┤"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  CPU Usage:           ") + " " + 
      this.getCpuColor(stats.system.cpu) + " ".repeat(39) + chalk.yellow("│"));
    
    console.log(chalk.yellow("│") + chalk.cyan("  Memory Usage:        ") + " " + 
      this.getMemoryColor(stats.system.memory) + " ".repeat(39) + chalk.yellow("│"));
    
    console.log(chalk.yellow("└─────────────────────────────────────────────────────────────────┘"));
    
    this.drawProgressBar(stats.system.cpu, "CPU");
    this.drawProgressBar(stats.system.memory, "MEM");
    
    console.log("");
  }

  private getPacketLossColor(loss: number): string {
    if (loss < 0.001) return chalk.green(`${(loss * 100).toFixed(3)}%`);
    if (loss < 0.01) return chalk.yellow(`${(loss * 100).toFixed(2)}%`);
    if (loss < 0.05) return chalk.red(`${(loss * 100).toFixed(2)}%`);
    return chalk.red.bold(`${(loss * 100).toFixed(2)}%`);
  }

  private getCpuColor(cpu: number): string {
    if (cpu < 50) return chalk.green(`${cpu.toFixed(1)}%`);
    if (cpu < 75) return chalk.yellow(`${cpu.toFixed(1)}%`);
    return chalk.red(`${cpu.toFixed(1)}%`);
  }

  private getMemoryColor(memory: number): string {
    if (memory < 50) return chalk.green(`${memory.toFixed(1)}%`);
    if (memory < 75) return chalk.yellow(`${memory.toFixed(1)}%`);
    return chalk.red(`${memory.toFixed(1)}%`);
  }

  private drawProgressBar(value: number, label: string): void {
    const width = 50;
    const filled = Math.floor((value / 100) * width);
    const empty = width - filled;
    
    const bar = "█".repeat(filled) + "░".repeat(empty);
    const color = value < 50 ? chalk.green : value < 75 ? chalk.yellow : chalk.red;
    
    console.log(chalk.gray(`  ${label}: [${color(bar)}] ${value.toFixed(1)}%`));
  }

  stop(): void {
    this.isRunning = false;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    console.log(chalk.yellow("\n[Dashboard] Stopped"));
  }
}