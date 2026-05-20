# Prevention metrics (blockint)

| Metric | Definition | Target |
|--------|------------|--------|
| modelaudit_init_block_rate | Init aborts / starts | Track; expect low in prod |
| hitl_pending_age_p99 | Time in PENDING_APPROVAL | < SLA per tenant |
| safety_block_count | BLOCK/TERMINATE per mode | Review weekly |
| retry_exhausted_rate | Escalations after 3 retries | < 5% steps |
| cross_tenant_policy_rejects | assertRuntimeProfile failures | 0 in prod |
| evil_mcp_terminate_count | TERMINATE events | 0; investigate any >0 |
| dry_run_ci_pass_rate | blockint-security.yml | 100% on main |

Collect via control-plane structured logs (`workflow_run_id` dimension). No secrets in metric labels.
