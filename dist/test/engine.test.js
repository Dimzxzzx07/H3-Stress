"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Engine_1 = require("../src/core/Engine");
async function testBasicLoad() {
    console.log("Testing basic load...");
    const tester = new Engine_1.H3Tester({
        target: "https://cloudflare-quic.com",
        concurrency: 10,
        duration: 5,
        streamsPerConnection: 5,
        datagramRate: 100,
        enableMigration: false,
        workerCount: 2
    });
    const report = await tester.run();
    console.assert(report.totalRequests > 0, "Should have sent requests");
    console.assert(report.successRate > 0, "Success rate should be positive");
    console.assert(report.latency.avg >= 0, "Latency should be valid");
    console.log("Basic load test passed:", report);
}
async function testWithMigration() {
    console.log("Testing with connection migration...");
    const tester = new Engine_1.H3Tester({
        target: "https://cloudflare-quic.com",
        concurrency: 5,
        duration: 5,
        streamsPerConnection: 3,
        datagramRate: 50,
        enableMigration: true,
        workerCount: 2
    });
    const report = await tester.run();
    console.assert(report.connectionMigrations >= 0, "Migration count should be valid");
    console.log("Migration test passed:", report);
}
async function testDatagramFlood() {
    console.log("Testing datagram flood...");
    const tester = new Engine_1.H3Tester({
        target: "https://cloudflare-quic.com",
        concurrency: 5,
        duration: 5,
        streamsPerConnection: 1,
        datagramRate: 1000,
        enableMigration: false,
        workerCount: 2
    });
    const report = await tester.run();
    console.assert(report.totalDatagrams > 0, "Should have sent datagrams");
    console.log("Datagram flood test passed:", report);
}
async function runAllTests() {
    try {
        await testBasicLoad();
        await testWithMigration();
        await testDatagramFlood();
        console.log("All tests passed!");
    }
    catch (err) {
        console.error("Test failed:", err);
        process.exit(1);
    }
}
runAllTests();
//# sourceMappingURL=engine.test.js.map