import {
  runInitSequence,
  type InitInput,
  type InitResult,
} from '@daemon/orchestrator';
import { smokeAll } from '@daemon/security-runner';

export type OrchestratorInitDeps = {
  tenantId: string;
  role?: string;
  readonly?: boolean;
  privileged?: boolean;
  controlPlaneReachable?: boolean;
  hitlReachable?: boolean;
  skipModelAudit?: boolean;
};

export async function runOrchestratorInitGate(
  deps: OrchestratorInitDeps,
): Promise<InitResult> {
  let modelAuditCritical = false;
  if (!deps.skipModelAudit) {
    const smoke = await smokeAll({ dryRun: true });
    if (!smoke.ok) {
      modelAuditCritical = true;
    }
  }

  const input: InitInput = {
    tenantId: deps.tenantId,
    role: deps.role ?? 'agent-service',
    readonly: deps.readonly ?? false,
    privileged: deps.privileged ?? false,
    controlPlaneReachable: deps.controlPlaneReachable ?? true,
    hitlReachable: deps.hitlReachable ?? true,
    modelAuditCritical,
    runtimeProfile: deps.readonly
      ? undefined
      : {
          memoryPolicy: {
            tenantId: deps.tenantId,
            scope: 'tenant',
            allowCrossTenantRead: false,
          },
          contextBudget: {
            tenantId: deps.tenantId,
            maxInputTokens: Number(
              process.env.ORCHESTRATOR_DEV_MAX_INPUT_TOKENS ?? '32000',
            ),
            maxOutputTokens: Number(
              process.env.ORCHESTRATOR_DEV_MAX_TOKENS ?? '4096',
            ),
            truncateStrategy: 'tail',
            hardStopOnExceed: true,
          },
          inferenceTopology: process.env.ANTHROPIC_BASE_URL
            ? 'local_lmstudio'
            : 'cloud_openrouter',
        },
  };

  return runInitSequence(input);
}
