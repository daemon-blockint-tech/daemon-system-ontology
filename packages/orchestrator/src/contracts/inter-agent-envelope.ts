import { z } from "zod";

export const INTER_AGENT_SCHEMA_VERSION = "2026-05-21" as const;

export const InterAgentEnvelopeSchema = z.object({
  schema_version: z.literal(INTER_AGENT_SCHEMA_VERSION),
  workflow_run_id: z.string().uuid(),
  correlation_id: z.string(),
  taskId: z.string(),
  tenantId: z.string(),
  from: z.string(),
  to: z.string(),
  intent: z.enum([
    "dispatch_step",
    "step_result",
    "propose",
    "escalate",
    "heartbeat",
  ]),
  agentId: z.string(),
  timestamp_iso8601: z.string().datetime(),
  payload: z.record(z.unknown()),
  artifacts: z
    .object({
      output_ref: z.string().optional(),
      finding_ids: z.array(z.string()).optional(),
    })
    .optional(),
  constraints: z
    .object({
      credentialRef: z.string().optional(),
      roe_id: z.string().optional(),
      sandbox: z.boolean().optional(),
    })
    .optional(),
  proposalRef: z.string().optional(),
  idempotency_key: z.string().optional(),
  escalationReason: z.string().optional(),
});

export type InterAgentEnvelope = z.infer<typeof InterAgentEnvelopeSchema>;

export function parseEnvelope(raw: unknown): InterAgentEnvelope {
  const parsed = InterAgentEnvelopeSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Invalid inter-agent envelope: ${parsed.error.message}`,
    );
  }
  return parsed.data;
}

export function rejectUnknownSchemaVersion(
  version: string,
): void {
  if (version !== INTER_AGENT_SCHEMA_VERSION) {
    throw new Error(`Unsupported schema_version: ${version}`);
  }
}
