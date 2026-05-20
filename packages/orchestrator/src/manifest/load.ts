import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const StepSchema = z.object({
  id: z.string(),
  subsystem: z.string(),
  blocking: z.boolean().optional(),
  parallel: z.boolean().optional(),
  optional: z.boolean().optional(),
  sandbox: z.boolean().optional(),
  action: z.string().optional(),
});

const ModeSchema = z.object({
  steps: z.array(StepSchema).optional(),
  requires_roe: z.string().optional(),
  delegates_to: z.string().optional(),
  hitl_mandatory: z.boolean().optional(),
  interval_seconds_default: z.number().optional(),
  optional_network_baseline_fase2b: z.boolean().optional(),
});

export const OrchestratorManifestSchema = z.object({
  orchestrator: z.object({
    id: z.string(),
    version: z.string(),
    init: z.object({
      sequence: z.array(z.string()),
      abort_conditions: z.array(z.string()),
    }),
  }),
  subsystems: z.record(
    z.object({
      repo: z.string(),
      role: z.string(),
      always_first: z.boolean().optional(),
      sandbox_only: z.boolean().optional(),
    }),
  ),
  orchestration_modes: z.object({
    AUDIT_PIPELINE: ModeSchema,
    RED_TEAM_SWEEP: ModeSchema,
    ONTOLOGY_OPERATION: ModeSchema,
    MONITORING_CYCLE: ModeSchema,
  }),
  safety_hierarchy: z.array(
    z.object({
      rule: z.string(),
      severity: z.string(),
      action_on_violation: z.enum(["BLOCK", "TERMINATE", "REJECT", "DENY"]),
    }),
  ),
  model_config: z.record(z.unknown()).optional(),
  budgets: z.record(z.unknown()).optional(),
  inter_agent_message_protocol: z
    .object({
      schema_version: z.string(),
      retry_max: z.number().optional(),
      retry_backoff_ms: z.array(z.number()).optional(),
    })
    .optional(),
});

export type OrchestratorManifest = z.infer<typeof OrchestratorManifestSchema>;
export type OrchestrationMode = keyof OrchestratorManifest["orchestration_modes"];

let cached: OrchestratorManifest | null = null;

export function manifestPath(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "..", "..", "orchestrator.manifest.json");
}

export function loadManifest(force = false): OrchestratorManifest {
  if (cached && !force) return cached;
  const raw = JSON.parse(readFileSync(manifestPath(), "utf8"));
  cached = OrchestratorManifestSchema.parse(raw);
  return cached;
}

export function getModeSteps(
  mode: OrchestrationMode,
): z.infer<typeof StepSchema>[] {
  const m = loadManifest();
  const cfg = m.orchestration_modes[mode];
  return cfg.steps ?? [];
}
