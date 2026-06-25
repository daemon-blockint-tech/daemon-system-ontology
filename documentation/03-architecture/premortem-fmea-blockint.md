# Pre-mortem / FMEA (blockint orchestrator)

| Failure mode | Effect | Detection | Mitigation |
|--------------|--------|-----------|------------|
| modelaudit skipped | Supply-chain risk | Init abort MODELAUDIT_FIRST | Always-first step + init smoke |
| Chat triggers DAG | Unauthorized run | Plugin read-only tools | SKILL_EXPLICIT_ONLY |
| evil_mcp host escape | Lateral movement | Sandbox flag + TERMINATE | EVIL_MCP_ISOLATION |
| Cross-tenant memory | Data leak | MemoryPolicy tenantId match | assertRuntimeProfileFailClosed |
| LM Studio down (dev) | Degraded dev | check-lmstudio warn | Cloud fallback OpenRouter |
| Parallel OOM | Step failures | max_parallel_subagents=2 | Queue excess |
| HITL down + privileged | Unsafe ops | init abort | hitl_unreachable_privileged |
| Wrong ROE type | Enterprise sim in v3 | reject EnterpriseAdversaryRoe | fase 2b |

RPN prioritization: evil_mcp escape, modelaudit skip, cross-tenant memory — highest.
