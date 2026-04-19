"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Http3Protocol = exports.FrameType = void 0;
const events_1 = require("events");
var FrameType;
(function (FrameType) {
    FrameType[FrameType["DATA"] = 0] = "DATA";
    FrameType[FrameType["HEADERS"] = 1] = "HEADERS";
    FrameType[FrameType["PRIORITY"] = 2] = "PRIORITY";
    FrameType[FrameType["CANCEL_PUSH"] = 3] = "CANCEL_PUSH";
    FrameType[FrameType["SETTINGS"] = 4] = "SETTINGS";
    FrameType[FrameType["PUSH_PROMISE"] = 5] = "PUSH_PROMISE";
    FrameType[FrameType["GOAWAY"] = 7] = "GOAWAY";
    FrameType[FrameType["MAX_PUSH_ID"] = 13] = "MAX_PUSH_ID";
})(FrameType || (exports.FrameType = FrameType = {}));
class Http3Protocol extends events_1.EventEmitter {
    constructor() {
        super();
        this.maxStreams = 100;
        this.maxDatagramSize = 1200;
        this.settings = new Map();
    }
    parseFrame(data) {
        if (data.length < 2)
            return null;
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
        if (data.length < offset + length)
            return null;
        return {
            type,
            length,
            payload: data.subarray(offset, offset + length)
        };
    }
    encodeFrame(frame) {
        const typeBuf = Buffer.alloc(1);
        typeBuf.writeUInt8(frame.type, 0);
        const lengthBuf = Buffer.alloc(8);
        let lengthBytes = 0;
        let len = frame.length;
        do {
            let byte = len & 0x7f;
            len >>= 7;
            if (len > 0)
                byte |= 0x80;
            lengthBuf[lengthBytes++] = byte;
        } while (len > 0);
        return Buffer.concat([typeBuf, lengthBuf.subarray(0, lengthBytes), frame.payload]);
    }
    createHeadersFrame(headers) {
        const headerBytes = this.encodeHeaders(headers);
        return {
            type: FrameType.HEADERS,
            length: headerBytes.length,
            payload: headerBytes
        };
    }
    encodeHeaders(headers) {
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
    createDataFrame(data) {
        return {
            type: FrameType.DATA,
            length: data.length,
            payload: data
        };
    }
    createSettingsFrame() {
        const settingsPayload = Buffer.alloc(0);
        return {
            type: FrameType.SETTINGS,
            length: settingsPayload.length,
            payload: settingsPayload
        };
    }
    createGoawayFrame(streamId) {
        const streamIdBuf = Buffer.alloc(8);
        streamIdBuf.writeBigUInt64BE(BigInt(streamId), 0);
        return {
            type: FrameType.GOAWAY,
            length: 8,
            payload: streamIdBuf
        };
    }
    parseSettings(settingsFrame) {
        const settings = new Map();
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
    getMaxConcurrentStreams() {
        return this.settings.get(0x3) || this.maxStreams;
    }
    getMaxDatagramFrameSize() {
        return this.settings.get(0x20) || this.maxDatagramSize;
    }
    updateSettings(newSettings) {
        for (const [key, value] of newSettings) {
            this.settings.set(key, value);
        }
    }
    isControlFrame(frameType) {
        return frameType === FrameType.SETTINGS ||
            frameType === FrameType.GOAWAY ||
            frameType === FrameType.MAX_PUSH_ID ||
            frameType === FrameType.CANCEL_PUSH;
    }
}
exports.Http3Protocol = Http3Protocol;
//# sourceMappingURL=Protocol.js.map