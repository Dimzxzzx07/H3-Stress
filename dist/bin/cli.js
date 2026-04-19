#!/usr/bin/env node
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const yargs_1 = __importDefault(require("yargs"));
const helpers_1 = require("yargs/helpers");
const Engine_1 = require("../src/core/Engine");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const argv = (0, yargs_1.default)((0, helpers_1.hideBin)(process.argv))
    .option("url", {
    alias: "u",
    type: "string",
    description: "Target URL",
    demandOption: true
})
    .option("concurrency", {
    alias: "c",
    type: "number",
    description: "Number of concurrent connections",
    default: 100
})
    .option("duration", {
    alias: "d",
    type: "string",
    description: "Test duration (e.g., 30s, 1m, 2h)",
    default: "30s"
})
    .option("streams-per-connection", {
    alias: "s",
    type: "number",
    description: "Streams per connection",
    default: 10
})
    .option("datagram-rate", {
    alias: "dr",
    type: "number",
    description: "Datagrams per second",
    default: 1000
})
    .option("enable-migration", {
    alias: "m",
    type: "boolean",
    description: "Enable connection migration simulation",
    default: false
})
    .option("workers", {
    alias: "w",
    type: "number",
    description: "Number of worker threads",
    default: 4
})
    .option("preset", {
    alias: "p",
    type: "string",
    description: "Load preset file",
    choices: ["aggressive", "balanced", "datagram-heavy"]
})
    .parseSync();
function parseDuration(duration) {
    const match = duration.match(/^(\d+)(s|m|h)$/);
    if (!match)
        return 30;
    const value = parseInt(match[1]);
    const unit = match[2];
    switch (unit) {
        case "s": return value;
        case "m": return value * 60;
        case "h": return value * 3600;
        default: return 30;
    }
}
async function main() {
    let config = {
        target: argv.url,
        concurrency: argv.concurrency,
        duration: parseDuration(argv.duration),
        streamsPerConnection: argv.streamsPerConnection,
        datagramRate: argv.datagramRate,
        enableMigration: argv.enableMigration,
        workerCount: argv.workers
    };
    if (argv.preset) {
        const presetPath = path.join(__dirname, "../presets", `${argv.preset}.json`);
        if (fs.existsSync(presetPath)) {
            const preset = JSON.parse(fs.readFileSync(presetPath, "utf8"));
            config = { ...config, ...preset };
        }
    }
    const tester = new Engine_1.H3Tester(config);
    process.on("SIGINT", () => {
        tester.stop();
        process.exit();
    });
    const report = await tester.run();
    console.log(JSON.stringify(report, null, 2));
}
main().catch(console.error);
//# sourceMappingURL=cli.js.map