import { describe, expect, it } from "vitest";
import { assertRuntimeProfileFailClosed } from "./agent-runtime-profile.js";

describe("assertRuntimeProfileFailClosed", () => {
  it("fails closed without memory policy in non-readonly", () => {
    const r = assertRuntimeProfileFailClosed({}, { readonly: false, tenantId: "t1" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("memory");
  });

  it("allows readonly without full profile", () => {
    const r = assertRuntimeProfileFailClosed(undefined, {
      readonly: true,
      tenantId: "t1",
    });
    expect(r.ok).toBe(true);
  });

  it("rejects tenant mismatch", () => {
    const r = assertRuntimeProfileFailClosed(
      {
        memoryPolicy: {
          tenantId: "other",
          scope: "tenant",
          allowCrossTenantRead: false,
        },
        contextBudget: {
          tenantId: "other",
          maxInputTokens: 1000,
          maxOutputTokens: 500,
          truncateStrategy: "tail",
          hardStopOnExceed: true,
        },
      },
      { readonly: false, tenantId: "t1" },
    );
    expect(r.ok).toBe(false);
  });
});
