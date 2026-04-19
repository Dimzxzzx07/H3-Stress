"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Connection_1 = require("../src/core/Connection");
const Migration_1 = require("../src/simulators/Migration");
async function testMigrationSimulator() {
    console.log("Testing migration simulator...");
    const connection = new Connection_1.H3Connection("https://cloudflare-quic.com", {
        connectionId: "test-conn",
        enableMigration: true
    });
    await connection.initialize();
    const migrator = new Migration_1.MigrationSimulator(connection);
    let migrationCount = 0;
    migrator.on("migration", (data) => {
        migrationCount++;
        console.log(`Migration ${data.migrationCount} to port ${data.newPort}`);
    });
    migrator.startRandomMigration(1000);
    await new Promise(resolve => setTimeout(resolve, 5000));
    migrator.stop();
    const stats = migrator.getStats();
    console.assert(stats.totalMigrations > 0, "Should have performed migrations");
    console.assert(stats.totalMigrations === migrationCount, "Migration count should match");
    await connection.close();
    console.log("Migration simulator test passed!");
}
async function testScenarioMigration() {
    console.log("Testing scenario-based migration...");
    const connection = new Connection_1.H3Connection("https://cloudflare-quic.com", {
        connectionId: "test-conn-2",
        enableMigration: true
    });
    await connection.initialize();
    const migrator = new Migration_1.MigrationSimulator(connection);
    let scenarioCompleted = false;
    migrator.on("scenario-complete", (data) => {
        scenarioCompleted = true;
        console.log(`Scenario ${data.scenario} completed in ${data.duration}ms`);
    });
    const result = await migrator.performMigrationWithScenario();
    console.assert(result.success === true, "Migration should succeed");
    console.assert(result.duration >= 0, "Duration should be valid");
    console.assert(scenarioCompleted, "Scenario event should fire");
    await connection.close();
    console.log("Scenario migration test passed!");
}
async function testMultipleMigrations() {
    console.log("Testing multiple migrations...");
    const connection = new Connection_1.H3Connection("https://cloudflare-quic.com", {
        connectionId: "test-conn-3",
        enableMigration: true
    });
    await connection.initialize();
    const migrator = new Migration_1.MigrationSimulator(connection);
    for (let i = 0; i < 5; i++) {
        await migrator.performMigrationWithScenario();
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    const stats = migrator.getStats();
    console.assert(stats.totalMigrations === 5, "Should have 5 migrations");
    await connection.close();
    console.log("Multiple migrations test passed!");
}
async function runMigrationTests() {
    try {
        await testMigrationSimulator();
        await testScenarioMigration();
        await testMultipleMigrations();
        console.log("All migration tests passed!");
    }
    catch (err) {
        console.error("Migration test failed:", err);
        process.exit(1);
    }
}
runMigrationTests();
//# sourceMappingURL=migration.test.js.map