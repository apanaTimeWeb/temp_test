import { ADMIN_STAFF_DIRECTORY_API } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { AdminStaffDirectoryApiResponseSchema } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type {
  AdminStaffActivityRecord,
  AdminStaffLoginHistoryRecord,
  AdminStaffSessionRecord,
} from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { toStaffDirectoryApiError } from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

const STAFF_DIRECTORY_STATUS_MAP: Record<string, 'Active' | 'Suspended' | 'Deactivated'> = {
  ACTIVE: 'Active', Active: 'Active', SUSPENDED: 'Suspended', Suspended: 'Suspended', DEACTIVATED: 'Deactivated', Deactivated: 'Deactivated',
};
function normalizeStaffDirectoryEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const envelope = rawPayload as Record<string, unknown>;
  if (!Array.isArray(envelope.data)) return rawPayload;
  return {
    ...envelope,
    data: envelope.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const rec = item as Record<string, unknown>;
      const rawStatus = typeof rec.status === 'string' ? rec.status : '';
      return {
        ...rec,
        ...(typeof rec.branchId === 'string' && rec.branchId.trim() ? { branchId: rec.branchId } : {}),
        ...(typeof rec.staffCode === 'string' && rec.staffCode.trim() ? { staffCode: rec.staffCode } : {}),
        ...(typeof (rec.role ?? rec.roleLabel) === 'string' ? { role: String(rec.role ?? rec.roleLabel) } : {}),
        ...(typeof rec.baseSalaryMinor === 'string' && rec.baseSalaryMinor.trim() ? { baseSalaryMinor: rec.baseSalaryMinor } : {}),
        ...(typeof rec.currency === 'string' && rec.currency.trim() ? { currency: rec.currency } : {}),
        ...(rec.bankDetails && typeof rec.bankDetails === 'object' ? { bankDetails: rec.bankDetails } : {}),
        branch: displayValue(rec.branch ?? rec.branchName),
        status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? rec.status,
        lastActive: displayValue(rec.lastActive ?? rec.lastActiveAt),
      };
    }),
  };
}

/** Typed feature-owned transport boundary. Exact backend fields are constrained by the current supplied frontend scope. */
export async function fetchAdminStaffDirectory(
  branchId?: string,
  dateFrom?: string,
  dateTo?: string,
): Promise<AdminStaffDirectoryManager[]> {
  const fetchOne = async (page: number) => {
    const qs = new URLSearchParams({ page: String(page), limit: '100' });
    if (branchId && branchId !== 'all' && branchId !== 'ALL') qs.set('branchId', branchId);
    if (dateFrom?.trim()) qs.set('dateFrom', dateFrom.trim());
    if (dateTo?.trim()) qs.set('dateTo', dateTo.trim());
    const raw = await apiFetch<unknown>(`${ADMIN_STAFF_DIRECTORY_API.LIST}?${qs.toString()}`);
    const meta = raw && typeof raw === 'object' && 'meta' in raw ? (raw as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizeStaffDirectoryEnvelope(raw), AdminStaffDirectoryApiResponseSchema).map((m) => ({ ...m, id: String(m.id) })), meta };
  };
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((m) => [m.id, m]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / 100)) || 1));
  for (let p = 2; p <= totalPages; p++) for (const m of (await fetchOne(p)).items) byId.set(m.id, m);
  return Array.from(byId.values());
}

interface StaffDirectoryEnvelope {
  success?: boolean;
  data?: unknown;
  message?: string;
  errorCode?: string;
  statusCode?: number;
  requestId?: string;
}

function assertStaffDirectorySuccess(rawPayload: unknown, fallbackError: string): StaffDirectoryEnvelope | unknown {
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && (rawPayload as StaffDirectoryEnvelope).success === false) {
    throw toStaffDirectoryApiError(rawPayload as StaffDirectoryEnvelope, fallbackError);
  }
  return rawPayload;
}

export interface AdminStaffCreateResult {
  manager: AdminStaffDirectoryManager;
  temporaryPassword: string;
  mustChangePassword: boolean;
}

export async function createAdminStaffMember(
  payload: {
    branchId: string; name: string; username: string; email: string; phone: string;
    password?: string; status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
    staffCode?: string; roleLabel?: string; baseSalaryMinor?: string; currency?: string;
    bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string; upiId?: string };
  },
  idempotencyKey: string,
): Promise<AdminStaffCreateResult> {
  const rawPayload = assertStaffDirectorySuccess(
    await apiFetch<StaffDirectoryEnvelope>(ADMIN_STAFF_DIRECTORY_API.LIST, { method: 'POST', idempotencyKey, body: JSON.stringify(payload) }),
    'Failed to create staff member',
  );
  const data = rawPayload && typeof rawPayload === 'object' && 'data' in rawPayload ? (rawPayload as StaffDirectoryEnvelope).data : rawPayload;
  const r = (data ?? {}) as Record<string, unknown>;
  const rawStatus = typeof r.status === 'string' ? r.status : 'ACTIVE';
  const manager: AdminStaffDirectoryManager = {
    id: String(r.id ?? ''),
    ...(typeof r.branchId === 'string' && r.branchId.trim() ? { branchId: r.branchId } : { branchId: payload.branchId }),
    ...(typeof r.staffCode === 'string' && r.staffCode.trim() ? { staffCode: r.staffCode } : payload.staffCode ? { staffCode: payload.staffCode } : {}),
    name: String(r.name ?? payload.name),
    username: String(r.username ?? payload.username),
    email: String(r.email ?? payload.email),
    phone: String(r.phone ?? payload.phone),
    branch: displayValue(r.branchName ?? r.branch),
    ...(typeof (r.roleLabel ?? r.role) === 'string' ? { role: String(r.roleLabel ?? r.role) } : payload.roleLabel ? { role: payload.roleLabel } : {}),
    ...(typeof r.baseSalaryMinor === 'string' && r.baseSalaryMinor.trim() ? { baseSalaryMinor: r.baseSalaryMinor } : payload.baseSalaryMinor ? { baseSalaryMinor: payload.baseSalaryMinor } : {}),
    ...(typeof r.currency === 'string' && r.currency.trim() ? { currency: r.currency } : payload.currency ? { currency: payload.currency } : {}),
    ...(r.bankDetails && typeof r.bankDetails === 'object' ? { bankDetails: r.bankDetails as AdminStaffDirectoryManager['bankDetails'] } : payload.bankDetails ? { bankDetails: payload.bankDetails } : {}),
    status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? 'Active',
    lastActive: displayValue(r.lastActiveAt ?? r.lastActive),
  };
  // AD-U28-B03: the one-time temporary credential is generated server-side and returned exactly once.
  return {
    manager,
    temporaryPassword: typeof r.temporaryPassword === 'string' ? r.temporaryPassword : '',
    mustChangePassword: Boolean(r.mustChangePassword ?? true),
  };
}

export async function updateAdminStaffMember(
  id: string,
  payload: {
    status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
    name?: string;
    phone?: string;
    roleLabel?: string;
    baseSalaryMinor?: string;
    currency?: string;
    bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string; upiId?: string };
  },
  idempotencyKey: string,
): Promise<void> {
  const rawPayload = await apiFetch<StaffDirectoryEnvelope>(ADMIN_STAFF_DIRECTORY_API.DETAIL(id), { method: 'PATCH', idempotencyKey, body: JSON.stringify(payload) });
  assertStaffDirectorySuccess(rawPayload, 'Failed to update staff member');
}

export interface AdminStaffResetPasswordPayload { mode: 'auto' | 'manual'; password?: string; requirePasswordChange: boolean; }
export interface AdminStaffResetPasswordResult { staffId: string; name: string; username: string; email: string; temporaryPassword: string; mustChangePassword: boolean; }

export async function resetAdminStaffPassword(
  id: string,
  payload: AdminStaffResetPasswordPayload,
  idempotencyKey: string,
): Promise<AdminStaffResetPasswordResult> {
  const rawPayload = assertStaffDirectorySuccess(
    await apiFetch<StaffDirectoryEnvelope>(ADMIN_STAFF_DIRECTORY_API.RESET_PASSWORD(id), { method: 'POST', idempotencyKey, body: JSON.stringify(payload) }),
    'Failed to reset staff password',
  );
  const data = rawPayload && typeof rawPayload === 'object' && 'data' in rawPayload ? (rawPayload as StaffDirectoryEnvelope).data : rawPayload;
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    staffId: String(r.staffId ?? id),
    name: String(r.name ?? ''),
    username: String(r.username ?? ''),
    email: String(r.email ?? ''),
    temporaryPassword: String(r.temporaryPassword ?? ''),
    mustChangePassword: Boolean(r.mustChangePassword ?? payload.requirePasswordChange),
  };
}

export async function uploadAdminStaffPhoto(
  id: string,
  file: File,
  idempotencyKey: string,
): Promise<{ photoUrl: string }> {
  const form = new FormData();
  form.append('file', file);
  const raw = assertStaffDirectorySuccess(
    await apiFetch<StaffDirectoryEnvelope>(ADMIN_STAFF_DIRECTORY_API.PHOTO(id), {
      method: 'POST',
      body: form,
      idempotencyKey,
    }),
    'Failed to upload profile photo',
  );
  const data = raw && typeof raw === 'object' && 'data' in raw ? (raw as StaffDirectoryEnvelope).data : raw;
  const r = (data ?? {}) as { photoUrl?: string };
  return { photoUrl: typeof r.photoUrl === 'string' ? r.photoUrl : ADMIN_STAFF_DIRECTORY_API.PHOTO(id) };
}

export async function deleteAdminStaffMember(id: string, idempotencyKey: string): Promise<void> {
  const rawPayload = await apiFetch<StaffDirectoryEnvelope>(ADMIN_STAFF_DIRECTORY_API.DETAIL(id), { method: 'DELETE', idempotencyKey });
  assertStaffDirectorySuccess(rawPayload, 'Failed to remove staff member');
}

const STAFF_AUDIT_PAGE_LIMIT = 100;
const STAFF_AUDIT_MAX_PAGES = 50;

interface AuditPaginationMeta {
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
}

function buildAuditQueryString(page: number, branchId?: string, staffId?: string): string {
  const qs = new URLSearchParams({ page: String(page), limit: String(STAFF_AUDIT_PAGE_LIMIT) });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') qs.set('branchId', branchId);
  if (staffId) qs.set('staffId', staffId);
  return `?${qs.toString()}`;
}

function unwrapAuditPage<T>(rawPayload: unknown, fallbackError: string): { items: T[]; meta?: AuditPaginationMeta } {
  if (!rawPayload || typeof rawPayload !== 'object') return { items: [] };
  const env = assertStaffDirectorySuccess(rawPayload, fallbackError) as StaffDirectoryEnvelope & { meta?: AuditPaginationMeta };
  return { items: Array.isArray(env.data) ? (env.data as T[]) : [], meta: env.meta };
}

async function fetchAllAuditPages<T>(endpoint: string, fallbackError: string, branchId?: string, staffId?: string): Promise<T[]> {
  const seen = new Map<string, T>();
  let fallbackIdx = 0;
  for (let page = 1; page <= STAFF_AUDIT_MAX_PAGES; page += 1) {
    const raw = await apiFetch<unknown>(`${endpoint}${buildAuditQueryString(page, branchId, staffId)}`);
    const { items, meta } = unwrapAuditPage<T>(raw, fallbackError);
    if (items.length === 0) break;
    for (const item of items) {
      const id = item && typeof item === 'object' && 'id' in item ? String((item as { id?: unknown }).id ?? '') : '';
      seen.set(id || `idx-${fallbackIdx++}`, item);
    }
    if (meta?.hasNextPage === false) break;
    if (typeof meta?.totalPages === 'number' && Number.isFinite(meta.totalPages) && meta.totalPages > 0 && page >= meta.totalPages) break;
    if (items.length < STAFF_AUDIT_PAGE_LIMIT) break;
    if (meta?.hasNextPage !== true && typeof meta?.total === 'number' && Number.isFinite(meta.total) && seen.size >= meta.total) break;
  }
  return Array.from(seen.values());
}

export async function fetchAdminStaffSessions(branchId?: string, staffId?: string): Promise<AdminStaffSessionRecord[]> {
  return fetchAllAuditPages<AdminStaffSessionRecord>(ADMIN_STAFF_DIRECTORY_API.SESSIONS, 'Failed to load active staff sessions', branchId, staffId);
}

export async function revokeAdminStaffSession(sessionId: string, idempotencyKey: string): Promise<void> {
  const raw = await apiFetch<StaffDirectoryEnvelope>(ADMIN_STAFF_DIRECTORY_API.REVOKE_SESSION(sessionId), { method: 'DELETE', idempotencyKey });
  assertStaffDirectorySuccess(raw, 'Failed to revoke session');
}

export async function fetchAdminStaffLoginHistory(branchId?: string, staffId?: string): Promise<AdminStaffLoginHistoryRecord[]> {
  return fetchAllAuditPages<AdminStaffLoginHistoryRecord>(ADMIN_STAFF_DIRECTORY_API.HISTORY, 'Failed to load login history', branchId, staffId);
}

export async function fetchAdminStaffActivity(branchId?: string, staffId?: string): Promise<AdminStaffActivityRecord[]> {
  return fetchAllAuditPages<AdminStaffActivityRecord>(ADMIN_STAFF_DIRECTORY_API.ACTIVITY, 'Failed to load staff activity', branchId, staffId);
}

