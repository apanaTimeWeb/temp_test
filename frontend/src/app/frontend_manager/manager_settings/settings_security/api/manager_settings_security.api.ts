import { MANAGER_SETTINGS_SECURITY_API } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import {
  ManagerSettingsSecurityMfaSetupResponseSchema,
  ManagerSettingsSecurityMfaToggleResponseSchema,
  ManagerSettingsSecurityPasswordChangeResponseSchema,
  ManagerSettingsSecurityRevokeOthersResponseSchema,
  ManagerSettingsSecurityRevokeSessionResponseSchema,
  ManagerSettingsSecuritySettingsSchema,
  type ManagerSettingsSecurityPayload,
} from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecurityApiSchema';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';
import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: StatusCodes.BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerSecuritySettings(
  params?: { page?: number; limit?: number; sessionPage?: number; sessionLimit?: number },
): Promise<ApiResponse<ManagerSettingsSecurityPayload>> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.sessionPage) qs.set('sessionPage', String(params.sessionPage));
  if (params?.sessionLimit) qs.set('sessionLimit', String(params.sessionLimit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_SETTINGS_SECURITY_API.SECURITY}${suffix}`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecuritySettingsSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerSettingsSecurityPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function updateManagerSecuritySettings(
  body: { mfaRequired: boolean },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerSettingsSecurityPayload>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.SECURITY, {
    method: 'PATCH', idempotencyKey, body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecuritySettingsSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<ManagerSettingsSecurityPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function setupManagerMfa(
  idempotencyKey: string,
): Promise<ApiResponse<{ secretKey: string; qrPayload: string }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.MFA_SETUP, {
    method: 'POST', idempotencyKey, body: JSON.stringify({}),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecurityMfaSetupResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ secretKey: string; qrPayload: string }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function verifyManagerMfa(
  totpCode: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ enabled: boolean; backupCodes?: string[] }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.MFA_VERIFY, {
    method: 'POST', idempotencyKey, body: JSON.stringify({ totpCode }),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecurityMfaToggleResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ enabled: boolean; backupCodes?: string[] }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function disableManagerMfa(
  totpCode: string | undefined,
  idempotencyKey: string,
): Promise<ApiResponse<{ enabled: boolean }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.MFA_DISABLE, {
    method: 'POST', idempotencyKey, body: JSON.stringify(totpCode ? { totpCode } : {}),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecurityMfaToggleResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ enabled: boolean }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function changeManagerPassword(
  body: { currentPassword: string; newPassword: string; confirmPassword: string },
  idempotencyKey: string,
): Promise<ApiResponse<{ updated: boolean; mustChangePassword: boolean; revokedSessionsCount?: number }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.PASSWORD, {
    method: 'PATCH', idempotencyKey, body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecurityPasswordChangeResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ updated: boolean; mustChangePassword: boolean; revokedSessionsCount?: number }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function revokeManagerSecuritySession(
  sessionId: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ revokedSessionId: string }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE', idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecurityRevokeSessionResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ revokedSessionId: string }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function revokeOtherManagerSecuritySessions(
  idempotencyKey: string,
): Promise<ApiResponse<{ revokedCount: number }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.REVOKE_OTHER_SESSIONS, {
    method: 'POST', idempotencyKey, body: JSON.stringify({}),
  });
  if (!res.success) return res;
  const parsed = ManagerSettingsSecurityRevokeOthersResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ revokedCount: number }>(res.requestId);
  return { ...res, data: parsed.data };
}
