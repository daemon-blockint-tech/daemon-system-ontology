# Lifecycle traceability matrix

| Requirement | Manifest / code | Test / CI | Doc |
|-------------|-----------------|-----------|-----|
| MODELAUDIT_FIRST | safety + AUDIT step 1 | smoke job | gate-catalog |
| HITL_MANDATORY | step 7 / worker | worker approved flag | daemon-orchestrator |
| Envelope v3 | InterAgentEnvelopeSchema | tenant-isolation.test | multi-agent-topology |
| MemoryPolicy tenant | assertRuntimeProfileFailClosed | agent-runtime-profile.test | mission-critical |
| AiRedTeamRoe | roe/gate.ts | RED_TEAM without roe blocks | ai-redteam-roe schema |
| Enterprise ROE deferred | EnterpriseAdversaryRoe schema | rejectEnterpriseRoeInV3 | fase2b doc |

Trace IDs: `workflow_run_id`, `taskId`, `tenantId` on all envelopes and response contracts.
