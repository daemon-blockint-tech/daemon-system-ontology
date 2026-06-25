# Gate catalog and stop-the-line

## Gates G0–G4

| Gate | Phase | Criteria |
|------|-------|----------|
| G0 | Design | Manifest + safety hierarchy reviewed |
| G1 | Fase 1 | security:smoke + orchestrator unit tests green |
| G2 | Fase 2 | Schemas + plugin + worker + ROE gate |
| G3 | Pre-deploy | HITL path verified; no silent DAG from chat |
| G4 | CI main | `blockint-security.yml` green |

## Stop-the-line triggers

- `modelaudit_critical` on init
- `EVIL_MCP_ISOLATION` breach → kill sandbox, TERMINATE workflow
- `memory_policy_missing_non_readonly` / `context_budget_missing_non_readonly`
- `hitl_unreachable_privileged`
- Retry exhausted → escalate to human (`escalationReason: retry_exhausted`)

Operator action: document in audit trail; do not bypass HITL or MODELAUDIT_FIRST.
