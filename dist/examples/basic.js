"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Engine_1 = require("../src/core/Engine");
async function main() {
    const tester = new Engine_1.H3Tester({
        target: "https://localhost:4433",
        concurrency: 100,
        duration: 30,
        streamsPerConnection: 50,
        datagramRate: 5000,
        enableMigration: true,
        workerCount: 4
    });
    const report = await tester.run();
    console.log("Test Complete");
    console.log("Total Requests:", report.totalRequests);
    console.log("Total Datagrams:", report.totalDatagrams);
    console.log("Success Rate:", (report.successRate * 100).toFixed(2) + "%");
    console.log("p99 Latency:", report.latency.p99.toFixed(2), "ms");
    console.log("Throughput:", report.throughput.requestsPerSecond.toFixed(2), "req/s");
    console.log("Packet Loss:", (report.packetLoss * 100).toFixed(4) + "%");
    console.log("Migrations:", report.connectionMigrations);
}
main().catch(console.error);
//# sourceMappingURL=basic.js.map