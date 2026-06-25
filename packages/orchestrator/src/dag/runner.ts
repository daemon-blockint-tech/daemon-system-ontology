import { randomUUID } from "node:crypto";
import type { SubAgentResult } from "../contracts/response-contract.js";
import { mergeSubAgentResults } from "../contracts/response-contract.js";
import type { ResponseContract } from "../contracts/response-contract.js";
import { getModeSteps, loadManifest, type OrchestrationMode } from "../manifest/load.js";
import { modelAuditMustPassFirst } from "../safety/evaluate.js";
import {
  runSubsystem,
  type RunnerOptions,
} from "@daemon/security-runner";
import { assertAiRedTeamRoeForMode } from "../roe/gate.js";

export type RunWorkflowInput = {
  mode: OrchestrationMode;
  tenantId: string;
  taskId: string;
  dryRun?: boolean;
  runner?: RunnerOptions;
  aiRedTeamRoe?: unknown;
  /** When true, HITL step passes without re-pending approval */
  hitlApproved?: boolean;
  /** When true, skip tool layers and promote findings from snapshot */
  promoteOnly?: boolean;
  /** Prior propose-run contract (required when promoteOnly) */
  promoteSnapshot?: ResponseContract;
};

export async function runWorkflow(
  input: RunWorkflowInput,
): Promise<ResponseContract> {
  if (input.promoteOnly && input.promoteSnapshot) {
    const { promoteFindingsAfterHitl, mergePromoteIntoResponse } = await import(
      "../promote/audit-report.js"
    );
    const promote = await promoteFindingsAfterHitl(input.promoteSnapshot);
    const hitl = {
      agentId: "subsystem:hitl",
      subsystem: "hitl",
      status: "PASS" as const,
      requiresHuman: false,
    };
    const base: ResponseContract = {
      ...input.promoteSnapshot,
      subAgentResults: [...input.promoteSnapshot.subAgentResults, hitl],
      requiresHuman: false,
      blockConditions: [],
    };
    return mergePromoteIntoResponse(base, promote);
  }

  const roeCheck = assertAiRedTeamRoeForMode(input.mode, input.aiRedTeamRoe);
  if (!roeCheck.ok) {
    return {
      workflowRunId: randomUUID(),
      taskId: input.taskId,
      tenantId: input.tenantId,
      mode: input.mode,
      subAgentResults: [],
      blockConditions: [roeCheck.reason],
      requiresHuman: true,
      status: "BLOCKED",
    };
  }

  const workflowRunId = randomUUID();
  const steps = getModeSteps(input.mode);
  const results: SubAgentResult[] = [];
  let modelAuditPassed = false;
  let blockingFailed = false;

  const layers: typeof steps[] = [];
  let current: typeof steps = [];
  for (const step of steps) {
    if (step.parallel && current.length > 0) {
      layers.push(current);
      current = [step];
    } else if (step.parallel) {
      current.push(step);
    } else {
      if (current.length) layers.push(current);
      current = [step];
    }
  }
  if (current.length) layers.push(current);

  const maxParallel =
    (loadBudgets().max_parallel_subagents as number) ?? 2;

  for (const layer of layers) {
    const batch = layer.slice(0, maxParallel);
    const layerResults = await Promise.all(
      batch.map((step) =>
        executeStep(step, {
          ...input,
          workflowRunId,
          modelAuditPassed,
        }),
      ),
    );
    results.push(...layerResults);

    for (const r of layerResults) {
      if (r.subsystem === "modelaudit" && r.status === "PASS") {
        modelAuditPassed = true;
      }
      const step = batch.find((s) => s.subsystem === r.subsystem);
      if (step?.blocking && r.status !== "PASS" && r.status !== "SKIP") {
        blockingFailed = true;
      }
    }

    if (blockingFailed) break;
  }

  const merged = mergeSubAgentResults(results, { blockingFailed });
  const pendingHitl = results.some(
    (r) => r.subsystem === "hitl" && r.requiresHuman,
  );

  return {
    workflowRunId,
    taskId: input.taskId,
    tenantId: input.tenantId,
    mode: input.mode,
    subAgentResults: results,
    blockConditions: merged.blockConditions,
    requiresHuman: merged.requiresHuman || pendingHitl,
    status: pendingHitl && merged.status === "COMPLETE"
      ? "PENDING_APPROVAL"
      : merged.status,
    inferenceTopology: input.runner?.dryRun
      ? "local_lmstudio"
      : undefined,
  };
}

async function executeStep(
  step: ReturnType<typeof getModeSteps>[number],
  ctx: RunWorkflowInput & {
    workflowRunId: string;
    modelAuditPassed: boolean;
  },
): Promise<SubAgentResult> {
  const subsystem = step.subsystem;

  if (subsystem === "hitl") {
    if (ctx.hitlApproved) {
      return {
        agentId: `subsystem:${subsystem}`,
        subsystem,
        status: "PASS",
        requiresHuman: false,
      };
    }
    return {
      agentId: `subsystem:${subsystem}`,
      subsystem,
      status: "PASS",
      requiresHuman: true,
    };
  }

  if (
    subsystem === "ontology" ||
    subsystem === "daemon_system_ontology" ||
    step.action?.startsWith("propose")
  ) {
    return {
      agentId: `subsystem:${subsystem}`,
      subsystem,
      status: "PASS",
      outputRef: `proposal:${ctx.taskId}:${step.id}`,
    };
  }

  if (subsystem === "orchestrator") {
    return {
      agentId: "orchestrator:score",
      subsystem,
      status: "PASS",
      score: 0,
    };
  }

  const safety = modelAuditMustPassFirst(subsystem, ctx.modelAuditPassed);
  if (safety) {
    return {
      agentId: `subsystem:${subsystem}`,
      subsystem,
      status: "BLOCKED",
      requiresHuman: true,
      errorCode: safety.rule,
    };
  }

  const out = await runSubsystem(subsystem, {
    tenantId: ctx.tenantId,
    taskId: ctx.taskId,
    workflowRunId: ctx.workflowRunId,
    dryRun: ctx.dryRun ?? ctx.runner?.dryRun,
    sandbox: step.sandbox,
    toolsRoot: ctx.runner?.toolsRoot,
  });

  return {
    agentId: `subsystem:${subsystem}`,
    subsystem,
    status: out.status,
    score: out.score,
    findingsCount: out.findingsCount,
    outputRef: out.outputRef,
    errorCode: out.errorCode,
  };
}

function loadBudgets(): Record<string, unknown> {
  return (loadManifest().budgets ?? {}) as Record<string, unknown>;
}
