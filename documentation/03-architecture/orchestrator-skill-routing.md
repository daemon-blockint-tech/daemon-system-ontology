# Orchestrator skill routing

See `skills/blockint-security/SKILL.md` for the canonical map.

## Deterministic routing (no LLM)

- Mode: CLI/API enum
- Steps: manifest `orchestration_modes`
- Subsystem: manifest step `subsystem`
- Blocks: safety hierarchy

## LLM routing

Only in `agent-service` via plugin-sdk. Supervisor DAG does not use LLM for step order.

## Subsystem repos

Cloned under `tools/` via `tools/clone-blockint.sh`. Runner uses dry-run when missing.
