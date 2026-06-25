const SUBSYSTEMS = [
  "modelaudit",
  "garak",
  "promptfoo",
  "inspect-ai",
  "ares",
  "evil-mcp",
] as const;

export async function smokeAll(options?: {
  dryRun?: boolean;
}): Promise<{ ok: boolean; results: Record<string, string> }> {
  const { runSubsystem } = await import("./index.js");
  const results: Record<string, string> = {};
  let ok = true;
  const workflowRunId = "00000000-0000-4000-8000-000000000001";

  for (const sub of SUBSYSTEMS) {
    const r = await runSubsystem(sub, {
      tenantId: "smoke",
      taskId: "smoke-task",
      workflowRunId,
      dryRun: options?.dryRun ?? true,
      sandbox: sub === "evil-mcp",
    });
    results[sub] = r.status;
    if (r.status === "FAIL" || r.status === "BLOCKED") ok = false;
  }

  return { ok, results };
}
