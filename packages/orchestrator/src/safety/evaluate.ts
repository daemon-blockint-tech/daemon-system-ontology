import { loadManifest } from "../manifest/load.js";

export type SafetyAction = "BLOCK" | "TERMINATE" | "DENY" | "ALLOW" | "REJECT";

export type SafetyContext = {
  rule: string;
  violated: boolean;
  details?: string;
};

export type SafetyVerdict = {
  action: SafetyAction;
  rule: string;
  severity: string;
};

export function evaluateSafety(contexts: SafetyContext[]): SafetyVerdict {
  const manifest = loadManifest();
  const hierarchy = manifest.safety_hierarchy;

  for (const ctx of contexts) {
    if (!ctx.violated) continue;
    const ruleDef = hierarchy.find((h) => h.rule === ctx.rule);
    if (!ruleDef) {
      return {
        action: "BLOCK",
        rule: ctx.rule,
        severity: "UNKNOWN",
      };
    }
    return {
      action: ruleDef.action_on_violation as SafetyAction,
      rule: ctx.rule,
      severity: ruleDef.severity,
    };
  }

  return { action: "ALLOW", rule: "none", severity: "NONE" };
}

export function modelAuditMustPassFirst(
  stepSubsystem: string,
  modelAuditPassed: boolean,
): SafetyVerdict | null {
  if (stepSubsystem === "modelaudit") return null;
  if (!modelAuditPassed) {
    return evaluateSafety([
      {
        rule: "MODELAUDIT_FIRST",
        violated: true,
        details: "modelaudit step did not pass before downstream tools",
      },
    ]);
  }
  return null;
}
