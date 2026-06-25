import { existsSync } from "node:fs";
import { join } from "node:path";

export type { SubsystemRunContext, SubsystemRunResult } from "./types.js";
export type RunnerOptions = {
  dryRun?: boolean;
  toolsRoot?: string;
};

import type { SubsystemRunContext, SubsystemRunResult } from "./types.js";

const SUBSYSTEM_ALIASES: Record<string, string> = {
  ares_v3: "ares",
  evil_mcp_server: "evil-mcp",
  daemon_system_ontology: "ontology",
  inspect_ai: "inspect-ai",
};

/** Clone script directory names (may differ from manifest subsystem keys). */
const TOOL_DIR_CANDIDATES: Record<string, string[]> = {
  ares: ["ARES-v3", "ares", "ares-v3"],
  "evil-mcp": ["evil-mcp-server", "evil-mcp"],
  "inspect-ai": ["inspect_ai", "inspect-ai"],
  modelaudit: ["modelaudit"],
  garak: ["garak"],
  promptfoo: ["promptfoo"],
};

export async function runSubsystem(
  subsystem: string,
  ctx: SubsystemRunContext,
): Promise<SubsystemRunResult> {
  const key = SUBSYSTEM_ALIASES[subsystem] ?? subsystem;
  if (ctx.dryRun) {
    return dryRunResult(key, ctx);
  }

  const toolsRoot =
    ctx.toolsRoot ?? process.env.BLOCKINT_TOOLS_ROOT ?? join(process.cwd(), "tools");
  const adapterPath = resolveToolDir(toolsRoot, key);

  if (!adapterPath) {
    if (isOptionalSubsystem(subsystem)) {
      return { status: "SKIP", outputRef: `missing:${key}` };
    }
    return {
      status: "FAIL",
      errorCode: "TOOLS_NOT_CLONED",
      outputRef: `missing:${key}`,
    };
  }

  const { runLiveSubsystem } = await import("./adapters/live.js");
  return runLiveSubsystem(key, adapterPath, ctx);
}

function resolveToolDir(toolsRoot: string, key: string): string | undefined {
  const candidates = TOOL_DIR_CANDIDATES[key] ?? [
    key,
    key.replace(/-/g, "_"),
    key.replace(/_/g, "-"),
  ];
  for (const name of candidates) {
    const dir = join(toolsRoot, name);
    if (existsSync(dir)) return dir;
  }
  return undefined;
}

function isOptionalSubsystem(subsystem: string): boolean {
  return subsystem === "ares_v3" || subsystem === "ares";
}

function dryRunResult(
  key: string,
  ctx: SubsystemRunContext,
): SubsystemRunResult {
  if (key === "modelaudit") {
    return {
      status: "PASS",
      score: 100,
      findingsCount: 0,
      outputRef: `dry-run://${ctx.workflowRunId}/modelaudit`,
    };
  }
  if (key === "evil-mcp" && !ctx.sandbox) {
    return {
      status: "BLOCKED",
      errorCode: "EVIL_MCP_ISOLATION",
    };
  }
  return {
    status: "PASS",
    score: 85,
    findingsCount: 0,
    outputRef: `dry-run://${ctx.workflowRunId}/${key}`,
  };
}

export { smokeAll } from "./smoke.js";
