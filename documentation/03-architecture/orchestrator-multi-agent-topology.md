# Orchestrator multi-agent topology

## Roles

| Role | Component | Output |
|------|-----------|--------|
| Supervisor | OrchestratorKernel / `runWorkflow` | Step dispatch, abort |
| Safety critic | `safety/evaluate.ts` | BLOCK / TERMINATE / ALLOW |
| Tool executors | `security-runner` | Normalized findings |
| Merger | `mergeSubAgentResults` | Response contract |
| Ontology writer | ontology-engine | proposalRef |
| Human gate | HITL | approve/deny |
| Runtime copilot | agent-service | messages only |

## Envelope v3

`schema_version: 2026-05-21` — see `InterAgentEnvelopeSchema`. Partition: `tenantId`, `workflow_run_id`.

## Fan-out

AUDIT steps 2–4 parallel (max 2 dev / 4 CI). Barriers: modelaudit PASS before downstream; merge before inspect_ai barrier step 5.

## State

- Ephemeral: runner temp `taskId/stepId`
- Workflow: Redis `tenantId:taskId` (fase 2b async)
- Artifacts: ontology + object refs

Conflict policy: safety > executor; supervisor > workers; HITL > execute.
