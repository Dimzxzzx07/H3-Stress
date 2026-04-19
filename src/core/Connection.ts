import { WebTransport } from "@fails-components/webtransport";
import { EventEmitter } from "events";
import * as dgram from "dgram";

interface ConnectionOptions {
  connectionId: string;
  enableMigration: boolean;
}

interface StreamWrapper {
  id: string;
  send: (data: Buffer) => Promise<void>;
  close: () => Promise<void>;
}

export class H3Connection extends EventEmitter {
  private url: string;
  private options: ConnectionOptions;
  private transport: any;
  private connectionId: string;
  private migrationCount: number;
  private streams: Map<string, any>;
  private datagramSocket: dgram.Socket | null;

  constructor(url: string, options: ConnectionOptions) {
    super();
    this.url = url;
    this.options = options;
    this.transport = null;
    this.connectionId = options.connectionId || Math.random().toString(36);
    this.migrationCount = 0;
    this.streams = new Map();
    this.datagramSocket = null;
  }

  async initialize(): Promise<boolean> {
    try {
      this.transport = new WebTransport(this.url);
      await this.transport.ready;
      
      if (this.options.enableMigration) {
        this.setupDatagramSocket();
      }
      
      return true;
    } catch (err) {
      throw err;
    }
  }

  private setupDatagramSocket(): void {
    this.datagramSocket = dgram.createSocket("udp4");
    this.datagramSocket.bind(0);
    
    this.datagramSocket.on("message", (msg: Buffer, rinfo: any) => {
      this.emit("datagram", msg, rinfo);
    });
  }

  async createStream(): Promise<any> {
    if (!this.transport) {
      throw new Error("Connection not initialized");
    }
    
    const stream = await this.transport.createBidirectionalStream();
    const streamId = Math.random().toString(36);
    
    const readable = stream.readable;
    const writable = stream.writable;
    
    const closeHandler = () => {
      this.streams.delete(streamId);
    };
    
    if (writable && typeof (writable as any).addEventListener === "function") {
      (writable as any).addEventListener("close", closeHandler);
    }
    
    this.streams.set(streamId, { readable, writable });
    
    return {
      id: streamId,
      send: async (data: Buffer) => {
        const writer = writable.getWriter();
        await writer.write(data);
        writer.releaseLock();
      },
      close: async () => {
        try {
          await writable.close();
        } catch (e) {
        }
        this.streams.delete(streamId);
      }
    };
  }

  async sendDatagram(data: Buffer): Promise<void> {
    if (!this.transport || !this.transport.datagrams) {
      throw new Error("Datagram not supported");
    }
    
    const writer = this.transport.datagrams.writable.getWriter();
    await writer.write(data);
    writer.releaseLock();
  }

  async migrateConnection(newPort: number): Promise<number> {
    if (!this.options.enableMigration) return this.migrationCount;
    
    this.migrationCount++;
    this.connectionId = `${this.connectionId}-mig-${this.migrationCount}`;
    
    if (this.datagramSocket) {
      this.datagramSocket.close();
      this.setupDatagramSocket();
    }
    
    this.emit("migrated", {
      count: this.migrationCount,
      newPort,
      connectionId: this.connectionId
    });
    
    return this.migrationCount;
  }

  async close(): Promise<void> {
    if (this.datagramSocket) {
      this.datagramSocket.close();
      this.datagramSocket = null;
    }
    
    for (const [id, stream] of this.streams) {
      try {
        if (stream.writable && typeof stream.writable.close === "function") {
          await stream.writable.close();
        }
      } catch (e) {
      }
    }
    this.streams.clear();
    
    if (this.transport) {
      await this.transport.close();
      this.transport = null;
    }
  }

  getConnectionId(): string {
    return this.connectionId;
  }

  getMigrationCount(): number {
    return this.migrationCount;
  }
}