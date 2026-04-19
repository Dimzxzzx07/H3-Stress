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

export class MigrationSimulator extends EventEmitter {
  private connection: H3Connection;
  private isRunning: boolean;
  private interval: NodeJS.Timeout | null;
  private migrationHistory: MigrationHistory[];

  constructor(connection: H3Connection) {
    super();
    this.connection = connection;
    this.isRunning = false;
    this.interval = null;
    this.migrationHistory = [];
  }

  startRandomMigration(intervalMs: number): void {
    this.isRunning = true;
    this.interval = setInterval(async () => {
      if (!this.isRunning) return;
      
      const newPort = Math.floor(Math.random() * (65535 - 1024) + 1024);
      const timestamp = Date.now();
      
      try {
        const count = await this.connection.migrateConnection(newPort);
        this.migrationHistory.push({
          timestamp,
          port: newPort,
          count
        });
        
        this.emit("migration", {
          connectionId: this.connection.getConnectionId(),
          migrationCount: count,
          newPort
        });
      } catch (err) {
        this.emit("error", err);
      }
    }, intervalMs);
  }

  private simulateNetworkSwitch(): { scenario: MigrationScenario; newPort: number } {
    const scenarios: MigrationScenario[] = [
      { type: "wifi", delay: 5, loss: 0.01 },
      { type: "4g", delay: 20, loss: 0.02 },
      { type: "3g", delay: 100, loss: 0.05 },
      { type: "satellite", delay: 500, loss: 0.10 }
    ];
    
    const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
    const newPort = Math.floor(Math.random() * 20000) + 10000;
    
    return { scenario, newPort };
  }

  async performMigrationWithScenario(): Promise<{ scenario: MigrationScenario; duration: number; success: boolean }> {
    const { scenario, newPort } = this.simulateNetworkSwitch();
    const startTime = Date.now();
    
    await this.connection.migrateConnection(newPort);
    const duration = Date.now() - startTime;
    
    this.emit("scenario-complete", {
      scenario: scenario.type,
      duration,
      success: true
    });
    
    return { scenario, duration, success: true };
  }

  stop(): void {
    this.isRunning = false;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  getStats(): { totalMigrations: number; lastMigration: MigrationHistory | null; history: MigrationHistory[] } {
    return {
      totalMigrations: this.migrationHistory.length,
      lastMigration: this.migrationHistory[this.migrationHistory.length - 1] || null,
      history: this.migrationHistory
    };
  }
}