"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.H3Connection = void 0;
const webtransport_1 = require("@fails-components/webtransport");
const events_1 = require("events");
const dgram = __importStar(require("dgram"));
class H3Connection extends events_1.EventEmitter {
    constructor(url, options) {
        super();
        this.url = url;
        this.options = options;
        this.transport = null;
        this.connectionId = options.connectionId || Math.random().toString(36);
        this.migrationCount = 0;
        this.streams = new Map();
        this.datagramSocket = null;
    }
    async initialize() {
        try {
            this.transport = new webtransport_1.WebTransport(this.url);
            await this.transport.ready;
            if (this.options.enableMigration) {
                this.setupDatagramSocket();
            }
            return true;
        }
        catch (err) {
            throw err;
        }
    }
    setupDatagramSocket() {
        this.datagramSocket = dgram.createSocket("udp4");
        this.datagramSocket.bind(0);
        this.datagramSocket.on("message", (msg, rinfo) => {
            this.emit("datagram", msg, rinfo);
        });
    }
    async createStream() {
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
        if (writable && typeof writable.addEventListener === "function") {
            writable.addEventListener("close", closeHandler);
        }
        this.streams.set(streamId, { readable, writable });
        return {
            id: streamId,
            send: async (data) => {
                const writer = writable.getWriter();
                await writer.write(data);
                writer.releaseLock();
            },
            close: async () => {
                try {
                    await writable.close();
                }
                catch (e) {
                }
                this.streams.delete(streamId);
            }
        };
    }
    async sendDatagram(data) {
        if (!this.transport || !this.transport.datagrams) {
            throw new Error("Datagram not supported");
        }
        const writer = this.transport.datagrams.writable.getWriter();
        await writer.write(data);
        writer.releaseLock();
    }
    async migrateConnection(newPort) {
        if (!this.options.enableMigration)
            return this.migrationCount;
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
    async close() {
        if (this.datagramSocket) {
            this.datagramSocket.close();
            this.datagramSocket = null;
        }
        for (const [id, stream] of this.streams) {
            try {
                if (stream.writable && typeof stream.writable.close === "function") {
                    await stream.writable.close();
                }
            }
            catch (e) {
            }
        }
        this.streams.clear();
        if (this.transport) {
            await this.transport.close();
            this.transport = null;
        }
    }
    getConnectionId() {
        return this.connectionId;
    }
    getMigrationCount() {
        return this.migrationCount;
    }
}
exports.H3Connection = H3Connection;
//# sourceMappingURL=Connection.js.map