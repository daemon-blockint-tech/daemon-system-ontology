import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { runSubsystem } from "../index.js";

describe("runSubsystem live adapters", () => {
  it("returns file:// outputRef when dryRun is false and tool dir exists", async () => {
    const toolsRoot = await mkdtemp(join(tmpdir(), "blockint-tools-"));
    const modelDir = join(toolsRoot, "modelaudit");
    await mkdir(modelDir, { recursive: true });
    await writeFile(join(modelDir, "README.md"), "# modelaudit\n", "utf8");

    const out = await runSubsystem("modelaudit", {
      tenantId: "t1",
      taskId: "task-1",
      workflowRunId: "11111111-1111-4111-8111-111111111111",
      dryRun: false,
      toolsRoot,
    });

    expect(out.outputRef).toMatch(/^file:\/\//);
    expect(out.outputRef).not.toMatch(/^dry-run:\/\//);
    expect(out.status).toBe("PASS");
  });

  it("dry-run still uses dry-run:// scheme", async () => {
    const out = await runSubsystem("modelaudit", {
      tenantId: "t1",
      taskId: "task-1",
      workflowRunId: "22222222-2222-4222-8222-222222222222",
      dryRun: true,
    });
    expect(out.outputRef).toMatch(/^dry-run:\/\//);
  });
});
