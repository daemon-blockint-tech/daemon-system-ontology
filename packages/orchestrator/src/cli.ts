#!/usr/bin/env node
import { runWorkflow } from "./dag/runner.js";
import type { OrchestrationMode } from "./manifest/load.js";
import { loadManifest } from "./manifest/load.js";
import { probeLmStudio } from "./messages/lmstudio-probe.js";
import { saveTaskSnapshot, saveTaskSnapshotFile } from "./snapshot/store.js";

const cmd = process.argv[2];

async function main() {
  if (cmd === "check-lmstudio") {
    const forceTools = process.argv.includes("--probe-tools");
    const result = await probeLmStudio({ forceToolsProbe: forceTools });
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.reachable ? 0 : 0);
  }

  if (cmd === "run") {
    const mode = (process.argv.find((a) => a.startsWith("--mode="))?.split("=")[1] ??
      "AUDIT_PIPELINE") as OrchestrationMode;
    const tenantId =
      process.argv.find((a) => a.startsWith("--tenant="))?.split("=")[1] ??
      "dev-tenant";
    const dryRun = !process.argv.includes("--live");
    const taskId = `cli-${Date.now()}`;
    const out = await runWorkflow({
      mode,
      tenantId,
      taskId,
      dryRun,
      runner: { dryRun, toolsRoot: process.env.BLOCKINT_TOOLS_ROOT },
    });
    if (out.status === "PENDING_APPROVAL") {
      saveTaskSnapshot(out);
      const path = await saveTaskSnapshotFile(out);
      console.error(`snapshot: ${path}`);
    }
    console.log(JSON.stringify(out, null, 2));
    process.exit(out.status === "BLOCKED" || out.status === "TERMINATED" ? 1 : 0);
  }

  if (cmd === "manifest") {
    console.log(JSON.stringify(loadManifest(), null, 2));
    process.exit(0);
  }

  console.error("Usage: daemon-orchestrator <run|check-lmstudio|manifest> [--mode=AUDIT_PIPELINE] [--tenant=id] [--live]");
  process.exit(2);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
