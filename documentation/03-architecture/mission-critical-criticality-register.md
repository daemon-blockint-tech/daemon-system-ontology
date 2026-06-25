# Mission-critical criticality register (blockint)

| Tier | Component | RTO target | Integrity |
|------|-----------|------------|-----------|
| T0 | MODELAUDIT_FIRST / init gate | 0 (block deploy) | CRITICAL |
| T0 | HITL channel (privileged) | 5m | CRITICAL |
| T1 | orchestrator-worker post-approval | 30m | HIGH |
| T1 | ontology propose/approve | 30m | HIGH |
| T2 | garak / promptfoo / inspect (parallel) | 4h | MEDIUM |
| T3 | MONITORING_CYCLE | 24h | LOW |

RED_TEAM_SWEEP and evil_mcp: T0 when sandbox breach → TERMINATE (EVIL_MCP_ISOLATION).

Enterprise adversary simulation: **out of v3** (fase 2b).
