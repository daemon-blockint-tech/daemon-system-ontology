# Blockint toolchain (dev)

## Prerequisites

- Node 20+, pnpm 10+
- Docker (optional): `docker compose -f docker-compose.dev.yml up -d`
- LM Studio on `:1234` (optional)

## Clone external tools

```bash
pnpm blockint:clone
# or: chmod +x tools/clone-blockint.sh && ./tools/clone-blockint.sh
export BLOCKINT_TOOLS_ROOT="$(pwd)/tools"
```

## Smoke and orchestrator

```bash
pnpm security:smoke              # dry-run
pnpm security:smoke:live         # requires cloned tools/

pnpm orchestrator:run            # dry-run, saves snapshot on PENDING_APPROVAL
pnpm orchestrator:run:live       # file:// outputRef under .blockint-artifacts/
```

Live acceptance (no `dry-run://` on tool subsystems):

```bash
node packages/orchestrator/dist/cli.js run --mode=AUDIT_PIPELINE --tenant=dev-tenant --live \
  | tee /tmp/audit-pipeline-live.json
jq -r '.subAgentResults[] | select(.subsystem != "hitl" and .subsystem != "daemon_system_ontology") | .outputRef' \
  /tmp/audit-pipeline-live.json | grep -E '^dry-run://' && exit 1 || echo PASS
```

## G3 HITL — worker approve + promote

1. Propose run (captures snapshot path on stderr):

```bash
pnpm orchestrator:run
# note taskId in JSON and snapshot path on stderr
```

2. Approve via worker:

```bash
pnpm --filter @daemon/orchestrator-worker build
HITL_APPROVED=true TENANT_ID=dev-tenant TASK_ID=<taskId> \
  TASK_SNAPSHOT_PATH=.blockint-snapshots/dev-tenant-<taskId>.json \
  node apps/orchestrator-worker/dist/index.js | jq '{status, auditReportRef, promotedFindingCount}'
```

Expect `status: COMPLETE`, `auditReportRef` as `file://.../audit-report.json`.

## G3 — ontology approve

`POST /actions/:proposalId/approve` with `actionTypeId: propose_audit_report` delegates to `executeBlockintAuditApproval` (requires `@daemon/orchestrator`). Payload should include `tenantId`, `taskId`, optional `snapshot`.

## LM Studio probe

```bash
unset CI SKIP_LMSTUDIO_TOOLS_PROBE
export ANTHROPIC_BASE_URL=http://127.0.0.1:1234
pnpm --filter @daemon/orchestrator build
node packages/orchestrator/dist/cli.js check-lmstudio | jq '.probes.tools_optional'
# or force tools probe: check-lmstudio --probe-tools
```

In CI, `tools_optional` reports `skipped_in_ci` when `CI=true`.

## Env

| Variable | Purpose |
|----------|---------|
| `BLOCKINT_TOOLS_ROOT` | Cloned repos root (default `./tools`) |
| `BLOCKINT_ARTIFACT_ROOT` | Live scan + audit report JSON (default `./.blockint-artifacts`) |
| `BLOCKINT_SNAPSHOT_DIR` | Propose-run snapshots (default `./.blockint-snapshots`) |
| `ORCHESTRATOR_INIT_FAIL_CLOSED` | agent-service abort on init failure |
| `WORKER_DRY_RUN` | `false` for live worker promote path |
