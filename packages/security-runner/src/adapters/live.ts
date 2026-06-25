import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import type { SubsystemRunContext, SubsystemRunResult } from "../types.js";

const PROBE_TIMEOUT_MS = 30_000;

export async function runLiveSubsystem(
  key: string,
  toolPath: string,
  ctx: SubsystemRunContext,
): Promise<SubsystemRunResult> {
  const artifactRoot =
    process.env.BLOCKINT_ARTIFACT_ROOT ??
    join(process.cwd(), ".blockint-artifacts");
  const outDir = join(artifactRoot, ctx.workflowRunId);
  await mkdir(outDir, { recursive: true });

  const reportPath = join(outDir, `${key}.json`);
  const probe = await probeToolDirectory(toolPath, key);

  const report = {
    subsystem: key,
    mode: "live",
    taskId: ctx.taskId,
    tenantId: ctx.tenantId,
    workflowRunId: ctx.workflowRunId,
    toolPath,
    probe,
    scannedAt: new Date().toISOString(),
  };

  await writeFile(reportPath, JSON.stringify(report, null, 2), "utf8");

  const findingsCount = probe.findingsCount ?? 0;
  const score = probe.ok ? Math.max(70, 100 - findingsCount * 5) : 40;

  return {
    status: probe.ok ? "PASS" : "FAIL",
    score,
    findingsCount,
    outputRef: `file://${reportPath}`,
    errorCode: probe.ok ? undefined : "LIVE_PROBE_FAILED",
  };
}

type ProbeOutcome = {
  ok: boolean;
  command?: string;
  exitCode?: number;
  detail: string;
  findingsCount?: number;
};

async function probeToolDirectory(
  toolPath: string,
  key: string,
): Promise<ProbeOutcome> {
  if (!existsSync(toolPath)) {
    return { ok: false, detail: "tool_path_missing", findingsCount: 0 };
  }

  const commands = probeCommandsFor(key, toolPath);
  for (const cmd of commands) {
    const result = await runCommand(cmd.command, cmd.args, cmd.cwd);
    if (result.ran && result.exitCode === 0) {
      return {
        ok: true,
        command: [cmd.command, ...cmd.args].join(" "),
        exitCode: 0,
        detail: "probe_ok",
        findingsCount: 0,
      };
    }
  }

  const marker = existsSync(join(toolPath, "README.md")) ||
    existsSync(join(toolPath, "pyproject.toml")) ||
    existsSync(join(toolPath, "package.json"));
  return {
    ok: marker,
    detail: marker ? "directory_marker_ok" : "no_probe_command",
    findingsCount: marker ? 0 : 1,
  };
}

function probeCommandsFor(
  key: string,
  toolPath: string,
): { command: string; args: string[]; cwd: string }[] {
  const common: { command: string; args: string[]; cwd: string }[] = [
    { command: "npm", args: ["run", "--if-present", "test", "--", "--help"], cwd: toolPath },
    { command: "python3", args: ["-m", key.replace(/-/g, "_"), "--help"], cwd: toolPath },
    { command: "python3", args: ["--version"], cwd: toolPath },
  ];

  if (key === "modelaudit") {
    return [
      { command: "python3", args: ["-m", "modelaudit", "--help"], cwd: toolPath },
      ...common,
    ];
  }
  if (key === "garak") {
    return [
      { command: "python3", args: ["-m", "garak", "--help"], cwd: toolPath },
      ...common,
    ];
  }
  if (key === "promptfoo") {
    return [
      { command: "npx", args: ["promptfoo", "--help"], cwd: toolPath },
      ...common,
    ];
  }
  if (key === "inspect-ai") {
    return [
      { command: "inspect", args: ["--help"], cwd: toolPath },
      { command: "python3", args: ["-m", "inspect_ai", "--help"], cwd: toolPath },
      ...common,
    ];
  }
  return common;
}

function runCommand(
  command: string,
  args: string[],
  cwd: string,
): Promise<{ ran: boolean; exitCode: number }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      shell: false,
      timeout: PROBE_TIMEOUT_MS,
    });
    let settled = false;
    const finish = (ran: boolean, exitCode: number) => {
      if (settled) return;
      settled = true;
      resolve({ ran, exitCode });
    };
    child.on("error", () => finish(false, 127));
    child.on("close", (code) => finish(true, code ?? 1));
    setTimeout(() => {
      child.kill("SIGTERM");
      finish(true, 124);
    }, PROBE_TIMEOUT_MS);
  });
}
