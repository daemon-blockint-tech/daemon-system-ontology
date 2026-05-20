import { tool } from 'langchain';
import { z } from 'zod';
import type { DaemonPlugin, PluginContext } from '../../types/plugin.types.js';

/**
 * Security plugin — read-only orchestrator visibility.
 * Does NOT dispatch DAG or subprocess tools from chat (HITL_MANDATORY / SKILL_EXPLICIT_ONLY).
 */
export const securityCorePlugin: DaemonPlugin = {
  id: 'security/core',
  name: 'Blockint Security',
  version: '3.0.0',
  category: 'custom',
  description:
    'Read orchestrator task status and safety rules; explicit user-driven workflows only',

  tools: [
    {
      id: 'get_orchestrator_status',
      name: 'Get Orchestrator Status',
      description:
        'Read workflow status for a task id. Does not start or execute security pipelines.',
      build(_ctx: PluginContext) {
        return tool(
          async ({ taskId }: { taskId: string }) => {
            return JSON.stringify({
              taskId,
              note: 'Use CLI orchestrator:run or approved worker for execution',
              hitlRequired: true,
              silentDagFromChat: false,
            });
          },
          {
            name: 'get_orchestrator_status',
            description: 'Read-only task/workflow status lookup',
            schema: z.object({ taskId: z.string() }),
          },
        );
      },
    },
    {
      id: 'list_safety_rules',
      name: 'List Safety Rules',
      description: 'List orchestrator safety hierarchy rules',
      build(_ctx: PluginContext) {
        return tool(async () => {
          return JSON.stringify({
            rules: [
              'MODELAUDIT_FIRST',
              'HITL_MANDATORY',
              'GARAK_PREGATES_DEPLOYMENT',
              'AUDIT_TRAIL_MANDATORY',
              'EVIL_MCP_ISOLATION',
              'SKILL_EXPLICIT_ONLY',
            ],
          });
        }, {
          name: 'list_safety_rules',
          description: 'List active safety hierarchy rules',
          schema: z.object({}),
        });
      },
    },
  ],
};
