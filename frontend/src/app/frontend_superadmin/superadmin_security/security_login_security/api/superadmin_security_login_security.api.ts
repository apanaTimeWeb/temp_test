// RESPONSIBILITY: Define the typed API/query boundary for security login security.
// FLOW: Feature caller -> superadmin_security/security_login_security/api/superadmin_security_login_security.api.ts -> apiFetch -> Zod validation -> backend controller.
import { z } from 'zod';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import {
  extractLoginSecurityArray,
  extractLoginSecurityObject,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/utils/SuperadminSecurityLoginSecurityEnvelope';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_API } from '@/app/frontend_superadmin/superadmin_security/security_login_security/config/superadmin_security_login_security.url_config';
import {
  LockedAccountsListResponseSchema,
  LoginSecurityPolicyResponseSchema,
  RecoveryLinkResponseSchema,
  SUPERADMIN_SECURITY_LOGIN_SCHEMA,
  UnlockAccountResponseSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema';
import type { SuperadminSecurityLoginRules } from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';

export const SUPERADMIN_SECURITY_LOGIN_SECURITY_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_LOGIN_SECURITY_API,
} as const;

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim() ? msg : fallbackMessage);
  }
}

export async function fetchLoginSecurityPolicy(): Promise<z.infer<typeof LoginSecurityPolicyResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.GET);
  assertApiOk(res, 'Failed to load login security policy');
  const obj = extractLoginSecurityObject(res);
  const parsed = LoginSecurityPolicyResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid login security policy payload');
  }
  return parsed.data;
}

export async function updateLoginSecurityPolicy(
  payload: SuperadminSecurityLoginRules,
  idempotencyKey?: string,
): Promise<z.infer<typeof LoginSecurityPolicyResponseSchema>> {
  const reqParsed = SUPERADMIN_SECURITY_LOGIN_SCHEMA.safeParse(payload);
  if (!reqParsed.success) {
    throw new Error('Invalid login security policy input');
  }
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(reqParsed.data),
  });
  assertApiOk(res, 'Failed to update login security policy');
  const obj = extractLoginSecurityObject(res);
  const parsed = LoginSecurityPolicyResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid updated login security policy payload');
  }
  return parsed.data;
}

export async function fetchLockedAccounts(
  page = 1,
  limit = 10,
): Promise<z.infer<typeof LockedAccountsListResponseSchema>> {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  const res = await apiFetch<unknown>(`${SUPERADMIN_SECURITY_LOGIN_SECURITY_API.LOCKED_ACCOUNTS}?${qs.toString()}`);
  assertApiOk(res, 'Failed to load locked accounts');

  const obj = extractLoginSecurityObject(res);
  if (obj && Array.isArray(obj.items)) {
    const parsed = LockedAccountsListResponseSchema.safeParse(obj);
    if (!parsed.success) {
      throw new Error('Invalid locked accounts payload');
    }
    return parsed.data;
  }

  const rawItems = extractLoginSecurityArray(res);
  if (!rawItems) {
    throw new Error('Unexpected locked accounts response shape');
  }
  const parsed = LockedAccountsListResponseSchema.safeParse({ total: rawItems.length, items: rawItems });
  if (!parsed.success) {
    throw new Error('Invalid locked accounts items');
  }
  return parsed.data;
}

export async function unlockLockedAccount(
  id: string,
  idempotencyKey?: string,
): Promise<z.infer<typeof UnlockAccountResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.UNLOCK_ACCOUNT(id), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, 'Failed to unlock account');
  const obj = extractLoginSecurityObject(res);
  const parsed = UnlockAccountResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid unlock account response');
  }
  return parsed.data;
}

export async function sendLockedAccountRecoveryLink(
  id: string,
  idempotencyKey?: string,
): Promise<z.infer<typeof RecoveryLinkResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.SEND_RECOVERY_LINK(id), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, 'Failed to dispatch recovery link');
  const obj = extractLoginSecurityObject(res);
  const parsed = RecoveryLinkResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid recovery link response');
  }
  return parsed.data;
}
