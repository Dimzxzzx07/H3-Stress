import { EventEmitter } from "events";

export interface Http3Frame {
  type: number;
  length: number;
  payload: Buffer;
}

export enum FrameType {
  DATA = 0x0,
  HEADERS = 0x1,
  PRIORITY = 0x2,
  CANCEL_PUSH = 0x3,
  SETTINGS = 0x4,
  PUSH_PROMISE = 0x5,
  GOAWAY = 0x7,
  MAX_PUSH_ID = 0xd
}

export class Http3Protocol extends EventEmitter {
  private maxStreams: number;
  private maxDatagramSize: number;
  private settings: Map<number, number>;

  constructor() {
    super();
    this.maxStreams = 100;
    this.maxDatagramSize = 1200;
    this.settings = new Map();
  }

  parseFrame(data: Buffer): Http3Frame | null {
    if (data.length < 2) return null;
    
    const type = data.readUInt8(0);
    let length = 0;
    let offset = 1;
    
    while (offset < data.length && (data[offset] & 0x80)) {
      length = (length << 7) | (data[offset] & 0x7f);
      offset++;
    }
    
    if (offset < data.length) {
      length = (length << 7) | data[offset];
      offset++;
    }
    
    if (data.length < offset + length) return null;
    
    return {
      type,
      length,
      payload: data.subarray(offset, offset + length)
    };
  }

  encodeFrame(frame: Http3Frame): Buffer {
    const typeBuf = Buffer.alloc(1);
    typeBuf.writeUInt8(frame.type, 0);
    
    const lengthBuf = Buffer.alloc(8);
    let lengthBytes = 0;
    let len = frame.length;
    
    do {
      let byte = len & 0x7f;
      len >>= 7;
      if (len > 0) byte |= 0x80;
      lengthBuf[lengthBytes++] = byte;
    } while (len > 0);
    
    return Buffer.concat([typeBuf, lengthBuf.subarray(0, lengthBytes), frame.payload]);
  }

  createHeadersFrame(headers: Record<string, string>): Http3Frame {
    const headerBytes = this.encodeHeaders(headers);
    return {
      type: FrameType.HEADERS,
      length: headerBytes.length,
      payload: headerBytes
    };
  }

  private encodeHeaders(headers: Record<string, string>): Buffer {
    let result = Buffer.alloc(0);
    
    for (const [key, value] of Object.entries(headers)) {
      const keyBuf = Buffer.from(key, "utf8");
      const valueBuf = Buffer.from(value, "utf8");
      
      const keyLenBuf = Buffer.alloc(2);
      keyLenBuf.writeUInt16BE(keyBuf.length, 0);
      
      const valueLenBuf = Buffer.alloc(2);
      valueLenBuf.writeUInt16BE(valueBuf.length, 0);
      
      result = Buffer.concat([result, keyLenBuf, keyBuf, valueLenBuf, valueBuf]);
    }
    
    return result;
  }

  createDataFrame(data: Buffer): Http3Frame {
    return {
      type: FrameType.DATA,
      length: data.length,
      payload: data
    };
  }

  createSettingsFrame(): Http3Frame {
    const settingsPayload = Buffer.alloc(0);
    return {
      type: FrameType.SETTINGS,
      length: settingsPayload.length,
      payload: settingsPayload
    };
  }

  createGoawayFrame(streamId: number): Http3Frame {
    const streamIdBuf = Buffer.alloc(8);
    streamIdBuf.writeBigUInt64BE(BigInt(streamId), 0);
    
    return {
      type: FrameType.GOAWAY,
      length: 8,
      payload: streamIdBuf
    };
  }

  parseSettings(settingsFrame: Http3Frame): Map<number, number> {
    const settings = new Map<number, number>();
    let offset = 0;
    
    while (offset < settingsFrame.payload.length) {
      let id = 0;
      let value = 0;
      
      while (offset < settingsFrame.payload.length && (settingsFrame.payload[offset] & 0x80)) {
        id = (id << 7) | (settingsFrame.payload[offset] & 0x7f);
        offset++;
      }
      
      if (offset < settingsFrame.payload.length) {
        id = (id << 7) | settingsFrame.payload[offset];
        offset++;
      }
      
      while (offset < settingsFrame.payload.length && (settingsFrame.payload[offset] & 0x80)) {
        value = (value << 7) | (settingsFrame.payload[offset] & 0x7f);
        offset++;
      }
      
      if (offset < settingsFrame.payload.length) {
        value = (value << 7) | settingsFrame.payload[offset];
        offset++;
      }
      
      settings.set(id, value);
    }
    
    return settings;
  }

  getMaxConcurrentStreams(): number {
    return this.settings.get(0x3) || this.maxStreams;
  }

  getMaxDatagramFrameSize(): number {
    return this.settings.get(0x20) || this.maxDatagramSize;
  }

  updateSettings(newSettings: Map<number, number>): void {
    for (const [key, value] of newSettings) {
      this.settings.set(key, value);
    }
  }

  isControlFrame(frameType: number): boolean {
    return frameType === FrameType.SETTINGS || 
           frameType === FrameType.GOAWAY || 
           frameType === FrameType.MAX_PUSH_ID ||
           frameType === FrameType.CANCEL_PUSH;
  }
}