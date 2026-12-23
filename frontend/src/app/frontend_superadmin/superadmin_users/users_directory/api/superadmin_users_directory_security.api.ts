// RESPONSIBILITY: Zod-validated API client for users_directory per-user security controls (1:1 backend parity).
// FLOW: useSuperadminUsersDirectorySecurity -> superadmin_users_directory_security.api.ts -> apiFetch -> backend controller.

import { z } from 'zod';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USERS_DIRECTORY_API } from '@/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config';
import { unwrapDirectoryEnvelope } from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryEnvelope';

export const DirectoryUserSessionSchema = z.object({
  sessionId: z.string(),
  device: z.string().default('Web Browser'),
  startedAt: z.string().default(''),
  lastSeenAt: z.string().default(''),
  expiresAt: z.string().optional(),
});

export const DirectoryUserLoginAttemptSchema = z.object({
  id: z.string(),
  timestamp: z.string().default(''),
  ip: z.string().default('Internal Audit'),
  device: z.string().default('Console'),
  browser: z.string().default('Web'),
  status: z.enum(['SUCCESS', 'FAILED']),
  failureReason: z.string().optional(),
});

export const DirectoryUserSecurityDetailSchema = z.object({
  userId: z.string(),
  email: z.string().default(''),
  displayName: z.string().default(''),
  status: z.enum(['Active', 'Locked', 'Suspended']),
  isLocked: z.boolean(),
  lockReason: z.string().optional(),
  mfaEnabled: z.boolean(),
  isTemporaryPassword: z.boolean().default(false),
  activeSessions: z.array(DirectoryUserSessionSchema).default([]),
  loginHistory: z.array(DirectoryUserLoginAttemptSchema).default([]),
});

export const PasswordResetResponseSchema = z.object({
  userId: z.string(),
  email: z.string().default(''),
  temporaryPasswordRequired: z.boolean().default(true),
  emailDispatched: z.boolean().default(false),
  message: z.string().default('Account marked for mandatory password reset on next login.'),
});

export type DirectoryUserSecurityDetailContract = z.infer<typeof DirectoryUserSecurityDetailSchema>;

export async function fetchDirectoryUserSecurity(userId: string): Promise<DirectoryUserSecurityDetailContract> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.SECURITY_DETAIL(userId), { method: 'GET' });
  return DirectoryUserSecurityDetailSchema.parse(unwrapDirectoryEnvelope(raw));
}

export async function lockDirectoryUser(
  userId: string,
  payload: { locked: boolean; reason?: string },
  idempotencyKey = createIdempotencyKey(),
) {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.LOCK(userId), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
  return unwrapDirectoryEnvelope(raw);
}

export async function forcePasswordResetDirectoryUser(userId: string, idempotencyKey = createIdempotencyKey()) {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.RESET_PASSWORD(userId), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return PasswordResetResponseSchema.parse(unwrapDirectoryEnvelope(raw));
}

export async function resetDirectoryUserMfa(userId: string, idempotencyKey = createIdempotencyKey()) {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.RESET_MFA(userId), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return unwrapDirectoryEnvelope(raw);
}

export async function revokeDirectoryUserSession(userId: string, sessionId: string, idempotencyKey = createIdempotencyKey()) {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.REVOKE_SESSION(userId), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ sessionId }),
  });
  return unwrapDirectoryEnvelope(raw);
}

export async function revokeAllDirectoryUserSessions(userId: string, idempotencyKey = createIdempotencyKey()) {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.REVOKE_ALL_SESSIONS(userId), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return unwrapDirectoryEnvelope(raw);
}
