---
name: blockint-security
description: Route blockint security orchestration modes, safety hierarchy, and subsystem skill mapping. Use for AUDIT_PIPELINE, RED_TEAM_SWEEP (ai-redteam ROE only), ontology security operations, and MONITORING_CYCLE. Hardware mitigations (MIE) do not replace orchestrator safety hierarchy or evil_mcp network isolation.
---

# Blockint Security (daemon-orchestrator v3.0.0)

## Orchestration modes

| Mode | When | Subsystems |
|------|------|------------|
| AUDIT_PIPELINE | Supply-chain + LLM audit | modelaudit → (garak, ares_v3, promptfoo) → inspect_ai → propose → HITL |
| RED_TEAM_SWEEP | Authorized adversarial eval | ROE+HITL → evil_mcp (sandbox) → garak ∥ inspect_ai → score → persist |
| ONTOLOGY_OPERATION | Propose/approve security objects | ontology engine + HITL |
| MONITORING_CYCLE | Scheduled health | monitoring skill; optional network baseline fase 2b |

## Safety hierarchy (never bypass from chat)

1. MODELAUDIT_FIRST
2. HITL_MANDATORY
3. GARAK_PREGATES_DEPLOYMENT
4. AUDIT_TRAIL_MANDATORY
5. EVIL_MCP_ISOLATION
6. SKILL_EXPLICIT_ONLY

## Skill → subsystem routing

| User intent | Skill / doc | Subsystem |
|-------------|-------------|-----------|
| Model supply chain scan | blockint-security | modelaudit |
| LLM probes | ai-redteam | garak |
| Prompt regression | prompt-engineer | promptfoo |
| Behavioral eval | ai-engineer | inspect_ai |
| Solana static audit | solana-security | ares_v3 |
| Adversarial MCP (sandbox) | ai-redteam | evil_mcp_server |
| Enterprise adversary sim | red-team-specialist | **fase 2b** — EnterpriseAdversaryRoe |

## Explicit-only execution

- Chat tools in `security/core` are **read-only** (status, list rules).
- Pipeline execution: CLI `pnpm orchestrator:run` or **orchestrator-worker** after HITL approval.
- Do not trigger hidden DAG from agent-service invoke.

## Dev inference

- LM Studio: `ANTHROPIC_BASE_URL=http://127.0.0.1:1234`, `pnpm dev:check-lmstudio`
- Production default: `openrouter:minimax/minimax-m2.7`
