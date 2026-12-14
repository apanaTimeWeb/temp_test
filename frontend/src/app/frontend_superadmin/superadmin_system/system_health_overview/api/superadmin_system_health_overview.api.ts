// RESPONSIBILITY: Define the typed API/query boundary for system health overview.
// FLOW: Feature caller -> superadmin_system/system_health_overview/api/superadmin_system_health_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/config/superadmin_system_health_overview.url_config';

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

export async function fetchSystemHealthOverview(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.GET);
}

export async function runSystemHealthDiagnostics(idempotencyKey: string): Promise<
  ApiResponse<{
    steps: SystemHealthDiagnosticStepResult[];
    completedAt: string;
    totalDurationMs: number;
  }>
> {
  return apiFetch(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.DIAGNOSTICS, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ scope: 'full' }),
  });
}

export async function executeSystemHealthAction(
  payload: { actionType: SystemHealthActionType; targetId: string; enabled?: boolean },
  idempotencyKey: string,
): Promise<
  ApiResponse<{
    actionType: string;
    targetId: string;
    enabled?: boolean;
    latencyMs: number;
    durationLabel: string;
    executedAt: string;
    health?: Record<string, unknown>;
  }>
> {
  return apiFetch(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.ACTIONS, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
}
