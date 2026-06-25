# MDASH industry comparison (reference)

Microsoft MDASH (May 2026 public materials) describes multi-agent debate for security analysis. **daemon-orchestrator v3** differs:

| Aspect | MDASH (reference) | daemon-orchestrator v3 |
|--------|-------------------|------------------------|
| Debate | Multi-agent debate loop | Deterministic DAG + safety critic |
| Execution | Research prototype framing | MODELAUDIT_FIRST + HITL + worker |
| Adversarial MCP | Not specified | evil_mcp sandbox-only |
| Debate mode | Core pattern | **Deferred** (fase 2b / optional) |

v3 prioritizes auditability, stop-the-line gates, and fail-closed init over unstructured debate.
