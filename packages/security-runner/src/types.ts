export type SubsystemRunResult = {
  status: "PASS" | "FAIL" | "SKIP" | "BLOCKED";
  score?: number;
  findingsCount?: number;
  outputRef?: string;
  errorCode?: string;
};

export type SubsystemRunContext = {
  tenantId: string;
  taskId: string;
  workflowRunId: string;
  dryRun?: boolean;
  sandbox?: boolean;
  toolsRoot?: string;
};
