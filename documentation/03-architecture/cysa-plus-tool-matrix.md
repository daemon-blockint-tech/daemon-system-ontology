# CySA+ tool matrix (blockint orchestrator)

| CySA+ domain | Orchestrator subsystem / control |
|--------------|----------------------------------|
| Vulnerability management | modelaudit, ares_v3 |
| Threat intelligence | garak, inspect_ai |
| Software assurance | promptfoo, MODELAUDIT_FIRST |
| Incident response | HITL, audit trail, worker |
| Architecture / hardening | safety hierarchy, EVIL_MCP_ISOLATION |

## M5 / MIE note

Apple M5 hardware mitigations (MIE) complement but **do not replace** orchestrator safety rules or evil_mcp network isolation.

## Skills

Activate `blockint-security` in tenant config; use `ai-redteam` only with `AiRedTeamRoe`, not enterprise adversary ROE.
