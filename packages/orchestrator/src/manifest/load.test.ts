import { describe, expect, it } from "vitest";
import { loadManifest, getModeSteps } from "./load.js";

describe("orchestrator manifest", () => {
  it("loads v3.0.0", () => {
    const m = loadManifest(true);
    expect(m.orchestrator.version).toBe("3.0.0");
    expect(m.orchestrator.id).toBe("daemon-orchestrator");
  });

  it("AUDIT_PIPELINE starts with modelaudit", () => {
    const steps = getModeSteps("AUDIT_PIPELINE");
    expect(steps[0]?.subsystem).toBe("modelaudit");
    expect(steps[0]?.blocking).toBe(true);
  });

  it("safety hierarchy includes MODELAUDIT_FIRST", () => {
    const m = loadManifest(true);
    const rules = m.safety_hierarchy.map((r) => r.rule);
    expect(rules).toContain("MODELAUDIT_FIRST");
    expect(rules).toContain("HITL_MANDATORY");
  });
});
