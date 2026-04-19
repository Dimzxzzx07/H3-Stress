import { H3Connection } from "../core/Connection";
import { EventEmitter } from "events";
interface MigrationScenario {
    type: string;
    delay: number;
    loss: number;
}
interface MigrationHistory {
    timestamp: number;
    port: number;
    count: number;
}
export declare class MigrationSimulator extends EventEmitter {
    private connection;
    private isRunning;
    private interval;
    private migrationHistory;
    constructor(connection: H3Connection);
    startRandomMigration(intervalMs: number): void;
    private simulateNetworkSwitch;
    performMigrationWithScenario(): Promise<{
        scenario: MigrationScenario;
        duration: number;
        success: boolean;
    }>;
    stop(): void;
    getStats(): {
        totalMigrations: number;
        lastMigration: MigrationHistory | null;
        history: MigrationHistory[];
    };
}
export {};
//# sourceMappingURL=Migration.d.ts.map