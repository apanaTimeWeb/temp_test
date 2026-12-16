// RESPONSIBILITY: Define the typed API/query boundary for security mfa.
// FLOW: Feature caller -> superadmin_security/security_mfa/api/superadmin_security_mfa.api.ts -> apiFetch -> Zod validation -> backend controller.
import { z } from 'zod';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray, extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_SECURITY_MFA_API } from '@/app/frontend_superadmin/superadmin_security/security_mfa/config/superadmin_security_mfa.url_config';
import {
  MfaEnrollmentsListResponseSchema,
  MfaPolicyPayloadSchema,
  MfaPolicyResponseSchema,
  MfaRecoveryCodesResponseSchema,
  MfaTestAuthResponseSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/schemas/SuperadminSecurityMfaPolicySchema';
import type { MfaPolicyPayloadDto } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaTypes';

export const SUPERADMIN_SECURITY_MFA_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_MFA_API,
} as const;

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim() ? msg : fallbackMessage);
  }
}

export async function fetchMfaPolicy(): Promise<z.infer<typeof MfaPolicyResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.GET);
  assertApiOk(res, 'Failed to load MFA policy');
  const obj = extractSuperadminObject(res);
  const parsed = MfaPolicyResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid MFA policy payload');
  }
  return parsed.data;
}

export async function updateMfaPolicy(
  payload: MfaPolicyPayloadDto,
  idempotencyKey?: string,
): Promise<z.infer<typeof MfaPolicyResponseSchema>> {
  const reqParsed = MfaPolicyPayloadSchema.safeParse(payload);
  if (!reqParsed.success) {
    throw new Error('Invalid MFA policy input');
  }
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(reqParsed.data),
  });
  assertApiOk(res, 'Failed to update MFA policy');
  const obj = extractSuperadminObject(res);
  const parsed = MfaPolicyResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid updated MFA policy payload');
  }
  return parsed.data;
}

export async function fetchMfaRecoveryCodes(): Promise<z.infer<typeof MfaRecoveryCodesResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.RECOVERY_CODES);
  assertApiOk(res, 'Failed to load recovery codes');
  const obj = extractSuperadminObject(res);
  const parsed = MfaRecoveryCodesResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid MFA recovery codes payload');
  }
  return parsed.data;
}

export async function regenerateMfaRecoveryCodes(
  idempotencyKey?: string,
): Promise<z.infer<typeof MfaRecoveryCodesResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.REGENERATE_RECOVERY_CODES, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, 'Failed to regenerate emergency recovery codes');
  const obj = extractSuperadminObject(res);
  const parsed = MfaRecoveryCodesResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid regenerated recovery codes payload');
  }
  return parsed.data;
}

export async function fetchMfaEnrollments(query: {
  page?: number;
  limit?: number;
  role?: 'All' | 'SuperAdmin' | 'Admin';
  search?: string;
} = {}): Promise<z.infer<typeof MfaEnrollmentsListResponseSchema>> {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set('page', String(query.page));
  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.role) params.set('role', query.role);
  if (query.search?.trim()) params.set('search', query.search.trim());
  const qs = params.toString();
  const url = qs
    ? `${SUPERADMIN_SECURITY_MFA_API.ENROLLMENTS}?${qs}`
    : SUPERADMIN_SECURITY_MFA_API.ENROLLMENTS;

  const res = await apiFetch<unknown>(url);
  assertApiOk(res, 'Failed to load MFA enrollment accounts');

  const obj = extractSuperadminObject(res);
  if (obj && Array.isArray(obj.items)) {
    const parsed = MfaEnrollmentsListResponseSchema.safeParse(obj);
    if (!parsed.success) {
      throw new Error('Invalid MFA enrollments response payload');
    }
    return parsed.data;
  }

  const rawItems = extractSuperadminArray(res);
  if (!rawItems) {
    throw new Error('Unexpected MFA enrollments response shape');
  }
  const parsed = MfaEnrollmentsListResponseSchema.safeParse({
    total: rawItems.length,
    items: rawItems,
  });
  if (!parsed.success) {
    throw new Error('Invalid MFA enrollment items');
  }
  return parsed.data;
}

export async function dispatchMfaTestAuth(
  id: string,
  idempotencyKey?: string,
): Promise<z.infer<typeof MfaTestAuthResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.TEST_AUTH(id), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, 'Failed to dispatch MFA verification challenge');
  const obj = extractSuperadminObject(res);
  const parsed = MfaTestAuthResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid MFA test-auth response');
  }
  return parsed.data;
}
