import { z } from 'zod';

export const AiRedTeamRoeSchema = z.object({
  roeId: z.string(),
  tenantId: z.string(),
  authorizedBy: z.string().optional(),
  scope: z.string().optional(),
  sandboxRequired: z.boolean().default(true),
  expiresAt: z.string().datetime().optional(),
});

export function assertAiRedTeamRoeForMode(
  mode: string,
  roe: unknown,
): { ok: true } | { ok: false; reason: string } {
  if (mode !== 'RED_TEAM_SWEEP') return { ok: true };
  const parsed = AiRedTeamRoeSchema.safeParse(roe);
  if (!parsed.success) {
    return { ok: false, reason: 'roe_missing_or_invalid' };
  }
  if (parsed.data.sandboxRequired !== true) {
    return { ok: false, reason: 'evil_mcp_requires_sandbox_roe' };
  }
  if (parsed.data.expiresAt) {
    const exp = Date.parse(parsed.data.expiresAt);
    if (!Number.isNaN(exp) && exp < Date.now()) {
      return { ok: false, reason: 'roe_expired' };
    }
  }
  return { ok: true };
}

export function rejectEnterpriseRoeInV3(roeType: string): boolean {
  return roeType === 'EnterpriseAdversaryRoe';
}
