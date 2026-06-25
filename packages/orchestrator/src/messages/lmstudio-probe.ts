import {
  MessageResponseSchema,
  MessagesCreateRequestSchema,
} from "../contracts/messages-api.js";

export type LmStudioProbeResult = {
  reachable: boolean;
  probes: Record<string, { ok: boolean; detail?: string }>;
};

function shouldSkipToolsProbe(forceToolsProbe?: boolean): boolean {
  if (forceToolsProbe) return false;
  if (process.env.SKIP_LMSTUDIO_TOOLS_PROBE === "1") return true;
  const ci = process.env.CI;
  return ci === "true" || ci === "1";
}

export async function probeLmStudio(options?: {
  baseUrl?: string;
  apiToken?: string;
  model?: string;
  forceToolsProbe?: boolean;
}): Promise<LmStudioProbeResult> {
  const base =
    options?.baseUrl ??
    process.env.ANTHROPIC_BASE_URL ??
    process.env.LM_STUDIO_BASE_URL ??
    "http://127.0.0.1:1234";
  const token =
    options?.apiToken ?? process.env.LM_API_TOKEN ?? "lm-studio";
  const model =
    options?.model ??
    process.env.ORCHESTRATOR_DEV_MODEL ??
    "microsoft/phi-4-reasoning-plus";

  const probes: Record<string, { ok: boolean; detail?: string }> = {
    health: { ok: false },
    messages_minimal: { ok: false },
    tools_optional: { ok: false },
  };

  try {
    const health = await fetch(`${base}/v1/models`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
    });
    probes.health = { ok: health.ok, detail: String(health.status) };
  } catch (e) {
    probes.health = {
      ok: false,
      detail: e instanceof Error ? e.message : "health_failed",
    };
    return { reachable: false, probes };
  }

  const body = MessagesCreateRequestSchema.parse({
    model,
    max_tokens: 16,
    messages: [{ role: "user", content: "ping" }],
  });

  try {
    const res = await fetch(`${base}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": token,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    const json = await res.json();
    const parsed = MessageResponseSchema.safeParse(json);
    probes.messages_minimal = {
      ok: res.ok && parsed.success,
      detail: parsed.success ? parsed.data.stop_reason : "parse_failed",
    };
  } catch (e) {
    probes.messages_minimal = {
      ok: false,
      detail: e instanceof Error ? e.message : "messages_failed",
    };
  }

  if (shouldSkipToolsProbe(options?.forceToolsProbe)) {
    probes.tools_optional = { ok: true, detail: "skipped_in_ci" };
  } else {
    probes.tools_optional = await probeToolsRoundtrip(base, token, model);
  }

  const reachable =
    probes.health.ok && probes.messages_minimal.ok;
  return { reachable, probes };
}

async function probeToolsRoundtrip(
  base: string,
  token: string,
  model: string,
): Promise<{ ok: boolean; detail?: string }> {
  const body = {
    model,
    max_tokens: 32,
    messages: [{ role: "user", content: "Reply with OK only." }],
    tools: [
      {
        name: "noop_probe",
        description: "Blockint LM Studio tools connectivity probe",
        input_schema: {
          type: "object",
          properties: { ping: { type: "string" } },
        },
      },
    ],
  };

  try {
    const res = await fetch(`${base}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": token,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      return { ok: false, detail: `tool_http_${res.status}` };
    }
    const json = (await res.json()) as { stop_reason?: string };
    return {
      ok: true,
      detail: json.stop_reason ? `tool_roundtrip_${json.stop_reason}` : "tool_roundtrip_ok",
    };
  } catch (e) {
    return {
      ok: false,
      detail: e instanceof Error ? e.message : "tools_probe_failed",
    };
  }
}
