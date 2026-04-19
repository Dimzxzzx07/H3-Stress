#!/usr/bin/env node

import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { H3Tester } from "../src/core/Engine";
import * as path from "path";
import * as fs from "fs";

interface Arguments {
  url: string;
  concurrency: number;
  duration: string;
  streamsPerConnection: number;
  datagramRate: number;
  enableMigration: boolean;
  workers: number;
  preset?: string;
}

const argv = yargs(hideBin(process.argv))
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
    choices: ["aggressive", "balanced", "datagram-heavy"] as const
  })
  .parseSync() as Arguments;

function parseDuration(duration: string): number {
  const match = duration.match(/^(\d+)(s|m|h)$/);
  if (!match) return 30;
  const value = parseInt(match[1]);
  const unit = match[2];
  switch(unit) {
    case "s": return value;
    case "m": return value * 60;
    case "h": return value * 3600;
    default: return 30;
  }
}

async function main(): Promise<void> {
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

  const tester = new H3Tester(config);
  
  process.on("SIGINT", () => {
    tester.stop();
    process.exit();
  });

  const report = await tester.run();
  console.log(JSON.stringify(report, null, 2));
}

main().catch(console.error);