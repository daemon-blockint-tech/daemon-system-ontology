import { z } from "zod";

export const SubAgentResultSchema = z.object({
  agentId: z.string(),
  subsystem: z.string(),
  status: z.enum(["PASS", "FAIL", "SKIP", "BLOCKED"]),
  score: z.number().min(0).max(100).optional(),
  findingsCount: z.number().int().nonnegative().optional(),
  outputRef: z.string().optional(),
  errorCode: z.string().optional(),
  requiresHuman: z.boolean().optional(),
});

export const ResponseContractSchema = z.object({
  status: z.enum(["COMPLETE", "BLOCKED", "PENDING_APPROVAL", "TERMINATED"]),
  workflowRunId: z.string().uuid(),
  taskId: z.string(),
  tenantId: z.string(),
  mode: z.enum([
    "AUDIT_PIPELINE",
    "RED_TEAM_SWEEP",
    "ONTOLOGY_OPERATION",
    "MONITORING_CYCLE",
  ]),
  subAgentResults: z.array(SubAgentResultSchema),
  blockConditions: z.array(z.string()).default([]),
  proposalRef: z.string().optional(),
  requiresHuman: z.boolean().default(false),
  inferenceTopology: z.enum(["local_lmstudio", "cloud_openrouter"]).optional(),
  auditReportRef: z.string().optional(),
  auditTrailRef: z.string().optional(),
  findingIds: z.array(z.string()).optional(),
  promotedFindingCount: z.number().int().nonnegative().optional(),
});

export type ResponseContract = z.infer<typeof ResponseContractSchema>;
export type SubAgentResult = z.infer<typeof SubAgentResultSchema>;

export function mergeSubAgentResults(
  results: SubAgentResult[],
  options?: { blockingFailed?: boolean },
): Pick<
  ResponseContract,
  "status" | "blockConditions" | "requiresHuman"
> {
  const blockConditions: string[] = [];
  let requiresHuman = false;

  for (const r of results) {
    if (r.status === "BLOCKED" || r.status === "FAIL") {
      blockConditions.push(`${r.subsystem}:${r.status}`);
    }
    if (r.requiresHuman) requiresHuman = true;
  }

  if (options?.blockingFailed) {
    return {
      status: "BLOCKED",
      blockConditions: [...blockConditions, "blocking_step_failed"],
      requiresHuman: true,
    };
  }

  const anyBlocked = results.some(
    (r) => r.status === "BLOCKED" || r.status === "FAIL",
  );
  if (anyBlocked) {
    return {
      status: "BLOCKED",
      blockConditions,
      requiresHuman: requiresHuman || true,
    };
  }

  return { status: "COMPLETE", blockConditions: [], requiresHuman };
}
