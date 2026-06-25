import { runWorkflow } from "../dag/runner.js";
import type { OrchestrationMode } from "../manifest/load.js";
import type { ResponseContract } from "../contracts/response-contract.js";
import {
  getTaskSnapshot,
  loadTaskSnapshotFile,
} from "../snapshot/store.js";

export type ApprovedTaskInput = {
  tenantId: string;
  taskId: string;
  mode: OrchestrationMode;
  approved: boolean;
  dryRun?: boolean;
  snapshot?: ResponseContract;
};

export async function runApprovedTask(
  input: ApprovedTaskInput,
): Promise<ResponseContract> {
  if (!input.approved) {
    throw new Error("hitl_not_approved");
  }

  let snapshot =
    input.snapshot ?? getTaskSnapshot(input.tenantId, input.taskId);

  if (!snapshot && process.env.TASK_SNAPSHOT_PATH) {
    snapshot = await loadTaskSnapshotFile(process.env.TASK_SNAPSHOT_PATH);
  }

  if (snapshot) {
    return runWorkflow({
      tenantId: input.tenantId,
      taskId: input.taskId,
      mode: input.mode,
      dryRun: input.dryRun ?? process.env.WORKER_DRY_RUN !== "false",
      promoteOnly: true,
      promoteSnapshot: snapshot,
      hitlApproved: true,
    });
  }

  return runWorkflow({
    tenantId: input.tenantId,
    taskId: input.taskId,
    mode: input.mode,
    dryRun: input.dryRun ?? process.env.WORKER_DRY_RUN !== "false",
    hitlApproved: true,
  });
}

export async function executeBlockintAuditApproval(payload: {
  tenantId: string;
  taskId: string;
  mode?: OrchestrationMode;
  snapshot?: ResponseContract;
}): Promise<ResponseContract> {
  return runApprovedTask({
    tenantId: payload.tenantId,
    taskId: payload.taskId,
    mode: payload.mode ?? "AUDIT_PIPELINE",
    approved: true,
    dryRun: process.env.WORKER_DRY_RUN !== "false",
    snapshot: payload.snapshot,
  });
}
