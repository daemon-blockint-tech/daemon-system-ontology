import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ResponseContract } from "../contracts/response-contract.js";
import type { SubAgentResult } from "../contracts/response-contract.js";

const TOOL_SUBSYSTEMS = new Set([
  "modelaudit",
  "garak",
  "promptfoo",
  "inspect_ai",
  "ares_v3",
  "evil_mcp_server",
]);

export type PromoteResult = {
  auditReportRef: string;
  auditTrailRef: string;
  findingIds: string[];
  promotedFindingCount: number;
  aggregateScore: number;
};

export async function promoteFindingsAfterHitl(
  snapshot: ResponseContract,
): Promise<PromoteResult> {
  const toolResults = snapshot.subAgentResults.filter((r) =>
    TOOL_SUBSYSTEMS.has(r.subsystem),
  );

  const findingIds: string[] = [];
  let scoreSum = 0;
  let scoreCount = 0;

  for (const r of toolResults) {
    const count = r.findingsCount ?? (r.status === "FAIL" ? 1 : 0);
    for (let i = 0; i < count; i++) {
      findingIds.push(
        `finding:${r.subsystem}:${snapshot.workflowRunId}:${findingIds.length}`,
      );
    }
    if (typeof r.score === "number") {
      scoreSum += r.score;
      scoreCount += 1;
    } else if (r.status === "PASS") {
      scoreSum += 85;
      scoreCount += 1;
    }
  }

  const aggregateScore =
    scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0;

  const artifactRoot =
    process.env.BLOCKINT_ARTIFACT_ROOT ??
    join(process.cwd(), ".blockint-artifacts");
  const outDir = join(artifactRoot, snapshot.workflowRunId);
  await mkdir(outDir, { recursive: true });

  const reportPath = join(outDir, "audit-report.json");
  const report = {
    reportId: `report:${snapshot.taskId}`,
    taskId: snapshot.taskId,
    tenantId: snapshot.tenantId,
    workflowRunId: snapshot.workflowRunId,
    aggregateScore,
    findingIds,
    status: "APPROVED",
    promotedAt: new Date().toISOString(),
    subAgentResults: snapshot.subAgentResults,
  };

  await writeFile(reportPath, JSON.stringify(report, null, 2), "utf8");

  const auditTrailRef = `audit:${snapshot.tenantId}:${snapshot.taskId}:${Date.now()}`;

  return {
    auditReportRef: `file://${reportPath}`,
    auditTrailRef,
    findingIds,
    promotedFindingCount: findingIds.length,
    aggregateScore,
  };
}

export function mergePromoteIntoResponse(
  base: ResponseContract,
  promote: PromoteResult,
): ResponseContract {
  return {
    ...base,
    status: "COMPLETE",
    requiresHuman: false,
    auditReportRef: promote.auditReportRef,
    auditTrailRef: promote.auditTrailRef,
    findingIds: promote.findingIds,
    promotedFindingCount: promote.promotedFindingCount,
    proposalRef: promote.auditReportRef,
  };
}

export function hitlSubsystemResult(approved: boolean): SubAgentResult {
  return {
    agentId: "subsystem:hitl",
    subsystem: "hitl",
    status: approved ? "PASS" : "BLOCKED",
    requiresHuman: !approved,
  };
}
