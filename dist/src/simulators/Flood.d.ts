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
export declare class FloodSimulator extends EventEmitter {
    private connection;
    private options;
    private streamsPerConnection;
    private datagramRate;
    private activeStreams;
    private isRunning;
    private stats;
    private datagramInterval;
    constructor(connection: H3Connection, options: FloodOptions);
    start(): void;
    private startStreamFlood;
    private loopStream;
    private startDatagramFlood;
    stop(): void;
    getStats(): FloodStats;
}
export {};
//# sourceMappingURL=Flood.d.ts.map