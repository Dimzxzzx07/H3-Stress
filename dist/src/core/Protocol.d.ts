import { EventEmitter } from "events";
export interface Http3Frame {
    type: number;
    length: number;
    payload: Buffer;
}
export declare enum FrameType {
    DATA = 0,
    HEADERS = 1,
    PRIORITY = 2,
    CANCEL_PUSH = 3,
    SETTINGS = 4,
    PUSH_PROMISE = 5,
    GOAWAY = 7,
    MAX_PUSH_ID = 13
}
export declare class Http3Protocol extends EventEmitter {
    private maxStreams;
    private maxDatagramSize;
    private settings;
    constructor();
    parseFrame(data: Buffer): Http3Frame | null;
    encodeFrame(frame: Http3Frame): Buffer;
    createHeadersFrame(headers: Record<string, string>): Http3Frame;
    private encodeHeaders;
    createDataFrame(data: Buffer): Http3Frame;
    createSettingsFrame(): Http3Frame;
    createGoawayFrame(streamId: number): Http3Frame;
    parseSettings(settingsFrame: Http3Frame): Map<number, number>;
    getMaxConcurrentStreams(): number;
    getMaxDatagramFrameSize(): number;
    updateSettings(newSettings: Map<number, number>): void;
    isControlFrame(frameType: number): boolean;
}
//# sourceMappingURL=Protocol.d.ts.map