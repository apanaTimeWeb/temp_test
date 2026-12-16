// RESPONSIBILITY: Define the typed API/query boundary for users directory with runtime Zod validation.
// FLOW: Hooks -> superadmin_users_directory.api.ts -> apiFetch -> backend controller.

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USERS_DIRECTORY_API } from '@/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config';
import {
  DirectoryLibraryOptionSchema,
  DirectoryUserRecordSchema,
  DirectoryWhatsappDispatchResultSchema,
  UsersDirectoryCommandResponseSchema,
  UsersDirectoryListEnvelopeSchema,
  type DirectoryWhatsappDispatchContract,
  type UsersDirectorySummaryContract,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

export const SUPERADMIN_USERS_DIRECTORY_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_USERS_DIRECTORY_API,
} as const;

export interface FetchUsersDirectoryParams {
  search?: string;
  role?: string;
  status?: string;
  twoFactor?: 'all' | 'enabled' | 'disabled';
  branch?: string;
  page?: number;
  limit?: number;
}

export interface UsersDirectoryListResult {
  items: SuperadminUserData[];
  total: number;
  page: number;
  limit: number;
  summary: UsersDirectorySummaryContract;
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    const message =
      typeof obj.message === 'string' && obj.message.trim()
        ? obj.message
        : 'Users directory request failed';
    throw new Error(message);
  }
  if ('data' in obj && obj.data !== undefined && obj.data !== null) {
    return obj.data;
  }
  return raw;
}

function normalizeUserRecord(raw: unknown): SuperadminUserData {
  const parsed = DirectoryUserRecordSchema.parse(raw);
  return {
    ...parsed,
    status: (parsed.status === 'Locked' ? 'Suspended' : parsed.status) as SuperadminUserData['status'],
    lastLogin: parsed.lastLogin ?? parsed.lastLoginAt ?? 'Never',
  };
}

export async function fetchUsersDirectory(
  query: FetchUsersDirectoryParams = {},
): Promise<UsersDirectoryListResult> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.role && query.role !== 'all' && query.role !== 'ALL') params.set('role', query.role);
  if (query.status && query.status !== 'all' && query.status !== 'ALL') {
    params.set('status', query.status);
  }
  if (query.twoFactor && query.twoFactor !== 'all') params.set('twoFactor', query.twoFactor);
  if (query.branch && query.branch !== 'all') params.set('branch', query.branch);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  const raw = await apiFetch<unknown>(`${SUPERADMIN_USERS_DIRECTORY_API.LIST}${qs ? `?${qs}` : ''}`);
  const unwrapped = unwrapEnvelope(raw);

  if (Array.isArray(unwrapped)) {
    const items = unwrapped.map((item) => normalizeUserRecord(item));
    return {
      items,
      total: items.length,
      page: query.page ?? 1,
      limit: query.limit ?? (items.length || 10),
      summary: {
        totalUsers: items.length,
        activeCount: items.filter((u) => u.status === 'Active').length,
        lockedCount: 0,
        twoFactorEnabledCount: items.filter((u) => u.twoFactor).length,
        superAdminCount: items.filter((u) => u.role === 'SuperAdmin').length,
      },
    };
  }

  const parsed = UsersDirectoryListEnvelopeSchema.safeParse(unwrapped);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid users directory response');
  }
  const items = parsed.data.items.map((item) => normalizeUserRecord(item));
  return {
    items,
    total: parsed.data.total ?? items.length,
    page: parsed.data.page ?? query.page ?? 1,
    limit: parsed.data.limit ?? query.limit ?? 10,
    summary: parsed.data.summary ?? {
      totalUsers: parsed.data.total ?? items.length,
      activeCount: items.filter((u) => u.status === 'Active').length,
      lockedCount: 0,
      twoFactorEnabledCount: items.filter((u) => u.twoFactor).length,
      superAdminCount: items.filter((u) => u.role === 'SuperAdmin').length,
    },
  };
}

export async function fetchUsersDirectoryLibraries(search?: string) {
  const params = new URLSearchParams();
  if (search?.trim()) params.set('search', search.trim());
  params.set('limit', '100');
  params.set('page', '1');
  const qs = params.toString();
  const raw = await apiFetch<unknown>(
    `${SUPERADMIN_USERS_DIRECTORY_API.LIBRARIES_LIST}${qs ? `?${qs}` : ''}`,
  );
  const unwrapped = unwrapEnvelope(raw);
  const list = Array.isArray(unwrapped)
    ? unwrapped
    : unwrapped && typeof unwrapped === 'object' && 'items' in unwrapped && Array.isArray((unwrapped as { items: unknown[] }).items)
      ? (unwrapped as { items: unknown[] }).items
      : [];
  return list.map((item) => DirectoryLibraryOptionSchema.parse(item));
}

export async function createDirectoryUser(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<SuperadminUserData | undefined> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
  const unwrapped = unwrapEnvelope(raw);
  const parsed = UsersDirectoryCommandResponseSchema.parse(unwrapped);
  return parsed.user ? normalizeUserRecord(parsed.user) : undefined;
}

export async function dispatchDirectoryUserWhatsapp(
  payload: { userIds: string[]; message: string },
  idempotencyKey?: string,
): Promise<DirectoryWhatsappDispatchContract> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.WHATSAPP_DISPATCH, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
  return DirectoryWhatsappDispatchResultSchema.parse(unwrapEnvelope(raw));
}

export async function updateDirectoryUser(
  id: string,
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<SuperadminUserData | undefined> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.UPDATE(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
  const unwrapped = unwrapEnvelope(raw);
  const parsed = UsersDirectoryCommandResponseSchema.parse(unwrapped);
  return parsed.user ? normalizeUserRecord(parsed.user) : undefined;
}

export async function updateDirectoryUserStatus(
  id: string,
  status: 'Active' | 'Suspended',
  idempotencyKey?: string,
): Promise<SuperadminUserData | undefined> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify({ status }),
  });
  const unwrapped = unwrapEnvelope(raw);
  const parsed = UsersDirectoryCommandResponseSchema.parse(unwrapped);
  return parsed.user ? normalizeUserRecord(parsed.user) : undefined;
}

export async function deleteDirectoryUser(
  id: string,
  idempotencyKey?: string,
): Promise<SuperadminUserData | undefined> {
  const raw = await apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.DELETE(id), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  const unwrapped = unwrapEnvelope(raw);
  const parsed = UsersDirectoryCommandResponseSchema.parse(unwrapped);
  return parsed.user ? normalizeUserRecord(parsed.user) : undefined;
}
