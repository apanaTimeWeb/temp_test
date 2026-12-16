// RESPONSIBILITY: Define the typed API/query boundary for security overview.
// FLOW: Feature caller -> superadmin_security/security_overview/api/superadmin_security_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_security/security_overview/config/superadmin_security_overview.url_config';

export const SUPERADMINSECURITYOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_OVERVIEW_API,
} as const;

export async function fetchSecurityOverview(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_OVERVIEW_API.GET);
}

export interface SecurityIsolationLibraryOption {
  id: string;
  code: string;
  name: string;
}

export interface SecurityIsolationProbeResult {
  status: number;
  code: string;
  message: string;
  blocked: boolean;
  timestamp: string;
}

export async function fetchSecurityIsolationLibraries(): Promise<ApiResponse<SecurityIsolationLibraryOption[]>> {
  return apiFetch<SecurityIsolationLibraryOption[]>(SUPERADMIN_SECURITY_OVERVIEW_API.LIBRARIES, {
    method: 'GET',
  });
}

export async function runSecurityIsolationProbe(
  payload: { sourceLibraryId: string; targetLibraryId: string; endpoint: string },
  idempotencyKey: string,
): Promise<ApiResponse<SecurityIsolationProbeResult>> {
  return apiFetch<SecurityIsolationProbeResult>(SUPERADMIN_SECURITY_OVERVIEW_API.ISOLATION_PROBE, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
}

export interface SecurityGovernanceAdminOption {
  id: string;
  email: string;
  name: string;
  role: string;
  branch: string;
}

export interface SecurityImpersonationResult {
  sessionId: string;
  targetEmail: string;
  durationMinutes: number;
  readOnly: boolean;
  expiresAt: string;
  loggedAt: string;
}

export async function fetchSecurityOverviewAdmins(): Promise<ApiResponse<SecurityGovernanceAdminOption[]>> {
  return apiFetch<SecurityGovernanceAdminOption[]>(SUPERADMIN_SECURITY_OVERVIEW_API.ADMINS, {
    method: 'GET',
  });
}

export async function startSecurityImpersonation(
  payload: { targetEmail: string; durationMinutes: number; readOnly: boolean; reason: string },
  idempotencyKey: string,
): Promise<ApiResponse<SecurityImpersonationResult>> {
  return apiFetch<SecurityImpersonationResult>(SUPERADMIN_SECURITY_OVERVIEW_API.IMPERSONATION, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
}
