import { assertRuntimeProfileFailClosed } from "../contracts/agent-runtime-profile.js";
import type { AgentRuntimeProfile } from "../contracts/agent-runtime-profile.js";
import { loadManifest } from "../manifest/load.js";

export type InitInput = {
  tenantId: string;
  role: string;
  readonly?: boolean;
  privileged?: boolean;
  runtimeProfile?: Partial<AgentRuntimeProfile>;
  modelAuditCritical?: boolean;
  controlPlaneReachable?: boolean;
  hitlReachable?: boolean;
};

export type InitResult =
  | { status: "ONLINE"; profile: AgentRuntimeProfile; sequence: string[] }
  | { status: "ABORT"; reason: string; abortCondition: string };

export async function runInitSequence(input: InitInput): Promise<InitResult> {
  const manifest = loadManifest();
  const { sequence, abort_conditions } = manifest.orchestrator.init;

  if (!input.tenantId?.trim()) {
    return {
      status: "ABORT",
      reason: "tenant_id_missing",
      abortCondition: "tenant_id_missing",
    };
  }

  if (input.modelAuditCritical) {
    return {
      status: "ABORT",
      reason: "modelaudit_critical",
      abortCondition: "modelaudit_critical",
    };
  }

  if (
    !input.readonly &&
    input.controlPlaneReachable === false
  ) {
    return {
      status: "ABORT",
      reason: "control_plane_unreachable",
      abortCondition: "control_plane_unreachable_non_readonly",
    };
  }

  const profileCheck = assertRuntimeProfileFailClosed(
    input.runtimeProfile,
    { readonly: !!input.readonly, tenantId: input.tenantId },
  );
  if (!profileCheck.ok) {
    const cond = profileCheck.reason.includes("memory")
      ? "memory_policy_missing_non_readonly"
      : "context_budget_missing_non_readonly";
    if (abort_conditions.includes(cond)) {
      return { status: "ABORT", reason: profileCheck.reason, abortCondition: cond };
    }
  }

  if (
    input.privileged &&
    input.hitlReachable === false
  ) {
    return {
      status: "ABORT",
      reason: "hitl_unreachable",
      abortCondition: "hitl_unreachable_privileged",
    };
  }

  let profile: AgentRuntimeProfile;
  if (profileCheck.ok) {
    profile = profileCheck.profile;
  } else {
    const readonlyProfile = assertRuntimeProfileFailClosed(undefined, {
      readonly: true,
      tenantId: input.tenantId,
    });
    if (!readonlyProfile.ok) {
      return {
        status: "ABORT",
        reason: readonlyProfile.reason,
        abortCondition: "context_budget_missing_non_readonly",
      };
    }
    profile = readonlyProfile.profile;
  }

  return {
    status: "ONLINE",
    profile,
    sequence,
  };
}
