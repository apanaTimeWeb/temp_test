// RESPONSIBILITY: Define the typed API/query boundary for system health overview with Zod runtime validation.
// FLOW: useSuperadminSystemHealthOverview -> superadmin_system_health_overview.api.ts -> apiFetch -> backend controller.

import { apiFetch } from '@/lib/api';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/config/superadmin_system_health_overview.url_config';
import {
  SystemHealthActionRequestSchema,
  SystemHealthActionResponseSchema,
  SystemHealthDiagnosticsResponseSchema,
  SystemHealthOverviewResponseSchema,
  type SystemHealthActionResult,
  type SystemHealthDiagnosticsResult,
  type SystemHealthOverviewData,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/schemas/SuperadminSystemHealthOverviewSchema';

export const SUPERADMINSYSTEMHEALTHOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API,
} as const;

export type SystemHealthActionType =
  | 'optimize_compute'
  | 'optimize_db'
  | 'ping_integration'
  | 'run_cron'
  | 'restart_service'
  | 'toggle_flag'
  | 'rollback_release';

export interface SystemHealthDiagnosticStepResult {
  id: string;
  name: string;
  category: string;
  status: 'passed' | 'warning';
  latency: string;
  details: string;
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    const message =
      typeof obj.message === 'string' && obj.message.trim()
        ? obj.message
        : 'System health request failed';
    throw new Error(message);
  }
  if ('data' in obj && obj.data && typeof obj.data === 'object' && !('telemetry' in obj)) {
    return obj.data;
  }
  return raw;
}

export async function fetchSystemHealthOverview(): Promise<SystemHealthOverviewData> {
  const res = await apiFetch<unknown>(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.GET);
  const parsed = SystemHealthOverviewResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid system health overview response');
  }
  return parsed.data;
}

export async function runSystemHealthDiagnostics(
  idempotencyKey: string,
): Promise<SystemHealthDiagnosticsResult> {
  const res = await apiFetch<unknown>(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.DIAGNOSTICS, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ scope: 'full' }),
  });
  const parsed = SystemHealthDiagnosticsResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid diagnostics response');
  }
  return parsed.data;
}

export async function executeSystemHealthAction(
  payload: { actionType: SystemHealthActionType; targetId: string; enabled?: boolean },
  idempotencyKey: string,
): Promise<SystemHealthActionResult> {
  const validated = SystemHealthActionRequestSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.ACTIONS, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validated),
  });
  const parsed = SystemHealthActionResponseSchema.safeParse(unwrapEnvelope(res));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid operational action response');
  }
  return parsed.data;
}
