import { EventEmitter } from "events";
interface ConnectionOptions {
    connectionId: string;
    enableMigration: boolean;
}
export declare class H3Connection extends EventEmitter {
    private url;
    private options;
    private transport;
    private connectionId;
    private migrationCount;
    private streams;
    private datagramSocket;
    constructor(url: string, options: ConnectionOptions);
    initialize(): Promise<boolean>;
    private setupDatagramSocket;
    createStream(): Promise<any>;
    sendDatagram(data: Buffer): Promise<void>;
    migrateConnection(newPort: number): Promise<number>;
    close(): Promise<void>;
    getConnectionId(): string;
    getMigrationCount(): number;
}
export {};
//# sourceMappingURL=Connection.d.ts.map