"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FloodSimulator = void 0;
const events_1 = require("events");
class FloodSimulator extends events_1.EventEmitter {
    constructor(connection, options) {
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
    start() {
        this.isRunning = true;
        this.startStreamFlood();
        this.startDatagramFlood();
    }
    async startStreamFlood() {
        for (let i = 0; i < this.streamsPerConnection; i++) {
            if (!this.isRunning)
                break;
            try {
                const stream = await this.connection.createStream();
                this.activeStreams.push(stream);
                this.loopStream(stream);
            }
            catch (err) {
                this.stats.errors++;
                this.emit("error", err);
            }
        }
    }
    async loopStream(stream) {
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
            }
            catch (err) {
                this.stats.errors++;
            }
            await new Promise(resolve => setTimeout(resolve, 10));
        }
    }
    startDatagramFlood() {
        const intervalMs = 1000 / this.datagramRate;
        this.datagramInterval = setInterval(async () => {
            if (!this.isRunning)
                return;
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
            }
            catch (err) {
                this.stats.errors++;
            }
        }, intervalMs);
    }
    stop() {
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
    getStats() {
        return { ...this.stats };
    }
}
exports.FloodSimulator = FloodSimulator;
//# sourceMappingURL=Flood.js.map