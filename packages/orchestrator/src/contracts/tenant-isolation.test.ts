import { describe, expect, it } from 'vitest';
import { assertRuntimeProfileFailClosed } from './agent-runtime-profile.js';
import { InterAgentEnvelopeSchema } from './inter-agent-envelope.js';

describe('tenant isolation', () => {
  it('rejects memory policy for wrong tenant', () => {
    const r = assertRuntimeProfileFailClosed(
      {
        memoryPolicy: {
          tenantId: 'tenant-a',
          scope: 'tenant',
          allowCrossTenantRead: false,
        },
        contextBudget: {
          tenantId: 'tenant-a',
          maxInputTokens: 1000,
          maxOutputTokens: 500,
          truncateStrategy: 'tail',
          hardStopOnExceed: true,
        },
      },
      { readonly: false, tenantId: 'tenant-b' },
    );
    expect(r.ok).toBe(false);
  });

  it('envelope requires tenantId partition', () => {
    const env = InterAgentEnvelopeSchema.parse({
      schema_version: '2026-05-21',
      workflow_run_id: '550e8400-e29b-41d4-a716-446655440000',
      correlation_id: 'task-1',
      taskId: 'task-1',
      tenantId: 'tenant-a',
      from: 'orchestrator',
      to: 'subsystem:garak',
      intent: 'dispatch_step',
      agentId: 'subsystem:garak',
      timestamp_iso8601: new Date().toISOString(),
      payload: { stepId: '2' },
    });
    expect(env.tenantId).toBe('tenant-a');
  });
});
