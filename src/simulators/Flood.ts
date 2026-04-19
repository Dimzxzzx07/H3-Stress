import { H3Connection } from "../core/Connection";
import { EventEmitter } from "events";

interface FloodOptions {
  streamsPerConnection: number;
  datagramRate: number;
}

interface FloodStats {
  requestsSent: number;
  datagramsSent: number;
  bytesSent: number;
  errors: number;
  latencies: number[];
}

export class FloodSimulator extends EventEmitter {
  private connection: H3Connection;
  private options: FloodOptions;
  private streamsPerConnection: number;
  private datagramRate: number;
  private activeStreams: any[];
  private isRunning: boolean;
  private stats: FloodStats;
  private datagramInterval: NodeJS.Timeout | null;

  constructor(connection: H3Connection, options: FloodOptions) {
    super();
    this.connection = connection;
    this.options = options;
    this.streamsPerConnection = options.streamsPerConnection || 10;
    this.datagramRate = options.datagramRate || 1000;
    this.activeStreams = [];
    this.isRunning = false;
    this.datagramInterval = null;
    this.stats = {
      requestsSent: 0,
      datagramsSent: 0,
      bytesSent: 0,
      errors: 0,
      latencies: []
    };
  }

  start(): void {
    this.isRunning = true;
    this.startStreamFlood();
    this.startDatagramFlood();
  }

  private async startStreamFlood(): Promise<void> {
    for (let i = 0; i < this.streamsPerConnection; i++) {
      if (!this.isRunning) break;
      
      try {
        const stream = await this.connection.createStream();
        this.activeStreams.push(stream);
        this.loopStream(stream);
      } catch (err) {
        this.stats.errors++;
        this.emit("error", err);
      }
    }
  }

  private async loopStream(stream: any): Promise<void> {
    while (this.isRunning) {
      const startTime = Date.now();
      const payload = Buffer.from(JSON.stringify({
        timestamp: startTime,
        streamId: stream.id,
        seq: this.stats.requestsSent
      }));
      
      try {
        await stream.send(payload);
        const latency = Date.now() - startTime;
        this.stats.latencies.push(latency);
        this.stats.requestsSent++;
        this.stats.bytesSent += payload.length;
        
        if (this.stats.latencies.length > 10000) {
          this.stats.latencies = this.stats.latencies.slice(-5000);
        }
        
        this.emit("stats", {
          requests: 1,
          datagrams: 0,
          latency
        });
      } catch (err) {
        this.stats.errors++;
      }
      
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  private startDatagramFlood(): void {
    const intervalMs = 1000 / this.datagramRate;
    
    this.datagramInterval = setInterval(async () => {
      if (!this.isRunning) return;
      
      const startTime = Date.now();
      const payload = Buffer.from(JSON.stringify({
        timestamp: startTime,
        type: "datagram",
        seq: this.stats.datagramsSent
      }));
      
      try {
        await this.connection.sendDatagram(payload);
        this.stats.datagramsSent++;
        this.stats.bytesSent += payload.length;
        
        this.emit("stats", {
          requests: 0,
          datagrams: 1,
          latency: Date.now() - startTime
        });
      } catch (err) {
        this.stats.errors++;
      }
    }, intervalMs);
  }

  stop(): void {
    this.isRunning = false;
    
    if (this.datagramInterval) {
      clearInterval(this.datagramInterval);
      this.datagramInterval = null;
    }
    
    for (const stream of this.activeStreams) {
      stream.close();
    }
    this.activeStreams = [];
  }

  getStats(): FloodStats {
    return { ...this.stats };
  }
}