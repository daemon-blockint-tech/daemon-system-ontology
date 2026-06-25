# daemon-orchestrator v3.0.0

Hub package: `packages/orchestrator` with manifest `orchestrator.manifest.json`.

## Modes

| Mode | Purpose |
|------|---------|
| AUDIT_PIPELINE | modelaudit-first, parallel LLM/static tools, propose AuditReport, HITL |
| RED_TEAM_SWEEP | AiRedTeamRoe + sandbox evil_mcp; garak ∥ inspect_ai |
| ONTOLOGY_OPERATION | Delegates to ontology engine |
| MONITORING_CYCLE | Plugin monitoring; optional network baseline (fase 2b) |

## Safety hierarchy

MODELAUDIT_FIRST, HITL_MANDATORY, GARAK_PREGATES_DEPLOYMENT, AUDIT_TRAIL_MANDATORY, EVIL_MCP_ISOLATION, SKILL_EXPLICIT_ONLY.

## CLI

```bash
pnpm orchestrator:run
pnpm security:smoke
pnpm dev:check-lmstudio
```

## Deployment

- **v3:** Post-HITL execution via `apps/orchestrator-worker` (sync).
- **fase 2b:** Async Redis queue, Nmap adapter, EnterpriseAdversaryRoe execution.

## Dev inference

LM Studio Anthropic-compatible API at `http://127.0.0.1:1234/v1/messages`. Production default: OpenRouter.
