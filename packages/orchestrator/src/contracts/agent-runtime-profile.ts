import { z } from "zod";

export const MemoryPolicySchema = z.object({
  tenantId: z.string().min(1),
  scope: z.enum(["session", "tenant", "global"]).default("tenant"),
  maxEntries: z.number().int().positive().optional(),
  retentionHours: z.number().positive().optional(),
  allowCrossTenantRead: z.literal(false).default(false),
});

export const ContextBudgetProfileSchema = z.object({
  tenantId: z.string().min(1),
  maxInputTokens: z.number().int().positive(),
  maxOutputTokens: z.number().int().positive(),
  truncateStrategy: z.enum(["head", "tail", "middle_summary"]).default("tail"),
  hardStopOnExceed: z.literal(true).default(true),
});

export const AgentRuntimeProfileSchema = z.object({
  memoryPolicy: MemoryPolicySchema,
  contextBudget: ContextBudgetProfileSchema,
  inferenceTopology: z.enum(["local_lmstudio", "cloud_openrouter"]).optional(),
});

export type MemoryPolicy = z.infer<typeof MemoryPolicySchema>;
export type ContextBudgetProfile = z.infer<typeof ContextBudgetProfileSchema>;
export type AgentRuntimeProfile = z.infer<typeof AgentRuntimeProfileSchema>;

export type InitReadonlyContext = {
  readonly: boolean;
  tenantId?: string;
};

export function assertRuntimeProfileFailClosed(
  profile: Partial<AgentRuntimeProfile> | undefined,
  ctx: InitReadonlyContext,
): { ok: true; profile: AgentRuntimeProfile } | { ok: false; reason: string } {
  if (ctx.readonly) {
    return {
      ok: true,
      profile: {
        memoryPolicy: {
          tenantId: ctx.tenantId ?? "readonly",
          scope: "session",
          allowCrossTenantRead: false,
        },
        contextBudget: {
          tenantId: ctx.tenantId ?? "readonly",
          maxInputTokens: 8192,
          maxOutputTokens: 1024,
          truncateStrategy: "tail",
          hardStopOnExceed: true,
        },
      },
    };
  }

  if (!profile?.memoryPolicy) {
    return { ok: false, reason: "memory_policy_missing_non_readonly" };
  }
  if (!profile?.contextBudget) {
    return { ok: false, reason: "context_budget_missing_non_readonly" };
  }

  const memory = MemoryPolicySchema.safeParse(profile.memoryPolicy);
  const budget = ContextBudgetProfileSchema.safeParse(profile.contextBudget);
  if (!memory.success) {
    return { ok: false, reason: `memory_policy_invalid:${memory.error.message}` };
  }
  if (!budget.success) {
    return {
      ok: false,
      reason: `context_budget_invalid:${budget.error.message}`,
    };
  }

  if (
    ctx.tenantId &&
    memory.data.tenantId !== ctx.tenantId
  ) {
    return { ok: false, reason: "memory_policy_tenant_mismatch" };
  }
  if (
    ctx.tenantId &&
    budget.data.tenantId !== ctx.tenantId
  ) {
    return { ok: false, reason: "context_budget_tenant_mismatch" };
  }

  return {
    ok: true,
    profile: {
      memoryPolicy: memory.data,
      contextBudget: budget.data,
      inferenceTopology: profile.inferenceTopology,
    },
  };
}
