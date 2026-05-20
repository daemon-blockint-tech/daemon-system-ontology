#!/usr/bin/env node
import { smokeAll } from "./smoke.js";

const cmd = process.argv[2] ?? "smoke";

async function main() {
  if (cmd === "smoke") {
    const dryRun = process.argv.includes("--dry-run") || !process.argv.includes("--live");
    const { ok, results } = await smokeAll({ dryRun });
    console.log(JSON.stringify({ ok, dryRun, results }, null, 2));
    process.exit(ok ? 0 : 1);
  }
  console.error(`Unknown command: ${cmd}`);
  process.exit(2);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
