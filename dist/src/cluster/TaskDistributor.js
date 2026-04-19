"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Connection_1 = require("../core/Connection");
const Migration_1 = require("../simulators/Migration");
const Flood_1 = require("../simulators/Flood");
let connections = [];
let isRunning = false;
let workerId = 0;
let config;
let stats = {
    requestsSent: 0,
    datagramsSent: 0,
    errors: 0,
    latencies: [],
    migrationsPerformed: 0
};
async function createConnection(target, id) {
    const conn = new Connection_1.H3Connection(target, {
        connectionId: id,
        enableMigration: config.enableMigration
    });
    await conn.initialize();
    return conn;
}
async function startTest(duration, concurrency) {
    isRunning = true;
    const startTime = Date.now();
    const endTime = startTime + (duration * 1000);
    const flooders = [];
    for (let i = 0; i < concurrency; i++) {
        try {
            const conn = await createConnection(config.target, `${workerId}-${i}`);
            connections.push(conn);
            if (config.enableMigration) {
                const migrator = new Migration_1.MigrationSimulator(conn);
                migrator.startRandomMigration(30000);
                migrator.on("migration", () => {
                    stats.migrationsPerformed++;
                });
            }
            const flooder = new Flood_1.FloodSimulator(conn, {
                streamsPerConnection: config.streamsPerConnection,
                datagramRate: config.datagramRate / (config.workerCount || 1)
            });
            flooder.on("stats", (stat) => {
                stats.requestsSent += stat.requests;
                stats.datagramsSent += stat.datagrams;
                if (stat.latency) {
                    stats.latencies.push(stat.latency);
                }
            });
            flooder.on("error", () => {
                stats.errors++;
            });
            flooder.start();
            flooders.push(flooder);
        }
        catch (err) {
            stats.errors++;
        }
    }
    while (isRunning && Date.now() < endTime) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (process.send) {
            process.send({
                type: "stats",
                data: {
                    requestsSent: stats.requestsSent,
                    datagramsSent: stats.datagramsSent,
                    errors: stats.errors,
                    latencies: stats.latencies.slice(-100),
                    migrationsPerformed: stats.migrationsPerformed
                }
            });
        }
    }
    for (const flooder of flooders) {
        flooder.stop();
    }
    await cleanup();
    if (process.send) {
        process.send({
            type: "complete",
            data: stats
        });
    }
}
async function cleanup() {
    isRunning = false;
    for (const conn of connections) {
        await conn.close();
    }
    connections = [];
}
process.on("message", async (message) => {
    switch (message.type) {
        case "init":
            workerId = message.data.workerId;
            config = message.data.config;
            if (process.send) {
                process.send({ type: "ready" });
            }
            break;
        case "start":
            await startTest(message.duration, message.concurrency);
            break;
        case "stop":
            await cleanup();
            process.exit(0);
            break;
    }
});
//# sourceMappingURL=TaskDistributor.js.map