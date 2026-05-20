export {
  runApprovedTask,
  executeBlockintAuditApproval,
} from '@daemon/orchestrator';
export type { ApprovedTaskInput } from '@daemon/orchestrator';

import { runApprovedTask } from '@daemon/orchestrator';
import type { OrchestrationMode } from '@daemon/orchestrator';

async function main() {
  const mode = (process.env.WORKER_MODE ?? 'AUDIT_PIPELINE') as OrchestrationMode;
  const out = await runApprovedTask({
    tenantId: process.env.TENANT_ID ?? 'dev-tenant',
    taskId: process.env.TASK_ID ?? `worker-${Date.now()}`,
    mode,
    approved: process.env.HITL_APPROVED === 'true',
    dryRun: process.env.WORKER_DRY_RUN !== 'false',
  });
  console.log(JSON.stringify(out, null, 2));
}

if (process.argv[1]?.includes('orchestrator-worker')) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
