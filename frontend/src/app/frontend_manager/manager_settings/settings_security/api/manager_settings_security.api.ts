import { MANAGER_SETTINGS_SECURITY_API } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import {
  ManagerSettingsSecurityPasswordChangeResponseSchema,
  ManagerSettingsSecurityRevokeOthersResponseSchema,
  ManagerSettingsSecurityRevokeSessionResponseSchema,
  ManagerSettingsSecuritySettingsSchema,
} from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecurityApiSchema';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: HTTP_BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerSecuritySettings(): Promise<ApiResponse<Record<string, unknown>>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.SECURITY, { method: 'GET' });
  if (!res.success) return res;

  const parsed = ManagerSettingsSecuritySettingsSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Record<string, unknown>>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function updateManagerSecuritySettings(
  body: { mfaRequired: boolean },
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.SECURITY, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsSecuritySettingsSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<Record<string, unknown>>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function changeManagerPassword(
  body: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  },
  idempotencyKey: string,
): Promise<ApiResponse<{ updated: boolean; mustChangePassword: boolean }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.PASSWORD, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsSecurityPasswordChangeResponseSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<{ updated: boolean; mustChangePassword: boolean }>(res.requestId);
  }

  return { ...res, data: parsed.data };
}

export async function revokeManagerSecuritySession(
  sessionId: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ revokedSessionId: string }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsSecurityRevokeSessionResponseSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<{ revokedSessionId: string }>(res.requestId);
  }

  return { ...res, data: parsed.data };
}

export async function revokeOtherManagerSecuritySessions(
  idempotencyKey: string,
): Promise<ApiResponse<{ revokedCount: number }>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.REVOKE_OTHER_SESSIONS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({}),
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsSecurityRevokeOthersResponseSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<{ revokedCount: number }>(res.requestId);
  }

  return { ...res, data: parsed.data };
}
