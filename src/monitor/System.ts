import si from "systeminformation";
import pidusage from "pidusage";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

interface SystemStats {
  timestamp: number;
  cpu: number;
  memory: number;
  memoryUsedMb: number;
  networkRx: number;
  networkTx: number;
}

interface PeakUsage {
  cpu: number;
  memory: number;
  udpBuffer: number;
}

export class SystemMonitor {
  private stats: SystemStats[];
  private isRunning: boolean;
  private interval: NodeJS.Timeout | null;
  private peakUsage: PeakUsage;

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

  start(intervalMs: number = 1000): void {
    this.isRunning = true;
    this.interval = setInterval(async () => {
      await this.collectStats();
    }, intervalMs);
  }

  private async collectStats(): Promise<void> {
    try {
      const currentLoad = await si.currentLoad();
      const mem = await si.mem();
      const network = await si.networkStats();
      
      const stats: SystemStats = {
        timestamp: Date.now(),
        cpu: currentLoad.currentLoad,
        memory: (mem.active / mem.total) * 100,
        memoryUsedMb: mem.active / 1024 / 1024,
        networkRx: network[0] ? network[0].rx_sec : 0,
        networkTx: network[0] ? network[0].tx_sec : 0
      };
      
      if (stats.cpu > this.peakUsage.cpu) this.peakUsage.cpu = stats.cpu;
      if (stats.memory > this.peakUsage.memory) this.peakUsage.memory = stats.memory;
      
      this.stats.push(stats);
      
      if (this.stats.length > 3600) {
        this.stats.shift();
      }
    } catch (err) {
      console.error("Failed to collect system stats:", err);
    }
  }

  async getUdpBufferSize(): Promise<number> {
    try {
      const { stdout } = await execAsync("sysctl net.core.rmem_max");
      const match = stdout.match(/\d+/);
      const size = match ? parseInt(match[0]) : 212992;
      this.peakUsage.udpBuffer = size;
      return size;
    } catch {
      return 212992;
    }
  }

  suggestUdpBufferOptimization(): { needsOptimization: boolean; command: string; message: string } {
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

  getStats(): SystemStats | null {
    return this.stats[this.stats.length - 1] || null;
  }

  getHistory(): SystemStats[] {
    return [...this.stats];
  }

  getPeakUsage(): PeakUsage {
    return { ...this.peakUsage };
  }

  stop(): void {
    this.isRunning = false;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
}