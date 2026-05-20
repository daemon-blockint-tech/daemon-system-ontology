import { describe, expect, it, beforeEach } from "vitest";
import { runWorkflow } from "./runner.js";
import {
  clearTaskSnapshots,
  saveTaskSnapshot,
} from "../snapshot/store.js";
import { runApprovedTask } from "../approve/run-approved-task.js";

describe("G3 HITL promote", () => {
  beforeEach(() => {
    clearTaskSnapshots();
  });

  it("propose run ends PENDING_APPROVAL then approve promotes to COMPLETE", async () => {
    const tenantId = "dev-tenant";
    const taskId = "hitl-test-1";
    const propose = await runWorkflow({
      mode: "AUDIT_PIPELINE",
      tenantId,
      taskId,
      dryRun: true,
    });
    expect(propose.status).toBe("PENDING_APPROVAL");
    saveTaskSnapshot(propose);

    const approved = await runApprovedTask({
      tenantId,
      taskId,
      mode: "AUDIT_PIPELINE",
      approved: true,
      dryRun: true,
    });

    expect(approved.status).toBe("COMPLETE");
    expect(approved.auditReportRef).toMatch(/^file:\/\//);
    expect(approved.promotedFindingCount).toBeGreaterThanOrEqual(0);
    expect(approved.findingIds?.length).toBe(approved.promotedFindingCount);
  });

  it("hitlApproved re-run without snapshot still completes HITL", async () => {
    const out = await runWorkflow({
      mode: "AUDIT_PIPELINE",
      tenantId: "dev-tenant",
      taskId: "hitl-test-2",
      dryRun: true,
      hitlApproved: true,
    });
    expect(out.status).toBe("COMPLETE");
    expect(out.subAgentResults.find((r) => r.subsystem === "hitl")?.requiresHuman).toBe(
      false,
    );
  });
});
