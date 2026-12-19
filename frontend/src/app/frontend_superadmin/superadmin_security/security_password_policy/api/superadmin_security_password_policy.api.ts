// RESPONSIBILITY: Define the typed API/query boundary for security password policy.
// FLOW: Feature caller -> superadmin_security/security_password_policy/api/superadmin_security_password_policy.api.ts -> apiFetch -> Zod validation -> backend controller.
import { z } from 'zod';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractPasswordPolicyObject } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/utils/SuperadminSecurityPasswordPolicyEnvelope';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_API } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/config/superadmin_security_password_policy.url_config';
import {
  PasswordPolicyResponseSchema,
  SUPERADMIN_SECURITY_PASSWORD_SCHEMA,
} from '@/app/frontend_superadmin/superadmin_security/security_password_policy/schemas/SuperadminSecurityPasswordPolicyPolicySchema';
import type { SuperadminSecurityPasswordPolicy } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyTypes';

export const SUPERADMIN_SECURITY_PASSWORD_POLICY_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_PASSWORD_POLICY_API,
} as const;

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim() ? msg : fallbackMessage);
  }
}

export async function fetchPasswordPolicy(): Promise<z.infer<typeof PasswordPolicyResponseSchema>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_PASSWORD_POLICY_API.GET);
  assertApiOk(res, 'Failed to load password policy');
  const obj = extractPasswordPolicyObject(res);
  const parsed = PasswordPolicyResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid password policy payload');
  }
  return parsed.data;
}

export async function updatePasswordPolicy(
  payload: SuperadminSecurityPasswordPolicy,
  idempotencyKey?: string,
): Promise<z.infer<typeof PasswordPolicyResponseSchema>> {
  const reqParsed = SUPERADMIN_SECURITY_PASSWORD_SCHEMA.safeParse(payload);
  if (!reqParsed.success) {
    throw new Error('Invalid password policy input');
  }
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_PASSWORD_POLICY_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(reqParsed.data),
  });
  assertApiOk(res, 'Failed to update password policy');
  const obj = extractPasswordPolicyObject(res);
  const parsed = PasswordPolicyResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid updated password policy payload');
  }
  return parsed.data;
}
