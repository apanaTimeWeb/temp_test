import { ADMIN_MEMBERS_BLACKLIST_API } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
import { ADMIN_BLACKLIST_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_blacklist/constants/admin_members_blacklist.constants';
import { AdminBlacklistApiResponseSchema } from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';
import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';

/** Maps only schema-supported fields; absent or blank display data is shown as unknown. */
export function nonBlankAdminBlacklistDisplayValue(value: string | undefined): string { return value?.trim() || '—'; }
const nonBlank = nonBlankAdminBlacklistDisplayValue;

function mapBlacklistRecord(record: Record<string, unknown>): AdminBlacklistRecord {
  const rawName = typeof record.studentName === 'string'
    ? record.studentName
    : typeof record.name === 'string'
      ? record.name
      : typeof record.fullName === 'string'
        ? record.fullName
        : undefined;
  const rawStatus = typeof record.status === 'string' ? record.status.trim().toUpperCase() : 'BLACKLISTED';
  return {
    id: String(record.id),
    name: nonBlank(rawName),
    phone: nonBlank(typeof record.phone === 'string' ? record.phone : undefined),
    reason: nonBlank(typeof record.reason === 'string' ? record.reason : undefined),
    blacklistedBy: nonBlank(typeof record.blacklistedBy === 'string' ? record.blacklistedBy : undefined),
    blacklistedOn:
      nonBlank(typeof record.blacklistedOn === 'string' ? record.blacklistedOn : undefined) !== '—'
        ? nonBlank(typeof record.blacklistedOn === 'string' ? record.blacklistedOn : undefined)
        : nonBlank(typeof record.date === 'string' ? record.date : undefined),
    previousSeat: nonBlank(typeof record.previousSeat === 'string' ? record.previousSeat : undefined),
    status: rawStatus === 'REVOKED' || rawStatus === 'PARDONED' ? 'Pardoned' : rawStatus === 'EXPIRED' ? 'Expired' : ADMIN_BLACKLIST_STATUS_VALUES[0],
    ...(typeof record.branchId === 'string' ? { branchId: record.branchId } : {}),
    ...(typeof record.branchName === 'string' && record.branchName.trim()
      ? { branch: record.branchName.trim() }
      : typeof record.branch === 'string' && record.branch.trim()
        ? { branch: record.branch.trim() }
        : {}),
    ...(typeof record.category === 'string' ? { category: record.category as AdminBlacklistRecord['category'] } : {}),
    ...(typeof record.banScope === 'string' ? { banScope: record.banScope as AdminBlacklistRecord['banScope'] } : {}),
    ...(typeof record.banDuration === 'string' ? { banDuration: record.banDuration as AdminBlacklistRecord['banDuration'] } : {}),
    ...(typeof record.banValidUntil === 'string' ? { banValidUntil: record.banValidUntil } : {}),
    ...(typeof record.incidentDate === 'string' ? { incidentDate: record.incidentDate } : {}),
    ...(typeof record.incidentLocation === 'string' ? { incidentLocation: record.incidentLocation } : {}),
    ...(typeof record.firRefNo === 'string' ? { firRefNo: record.firRefNo } : {}),
    ...(typeof record.revokedSeat === 'boolean' ? { revokedSeat: record.revokedSeat } : {}),
    ...(typeof record.revokedLocker === 'boolean' ? { revokedLocker: record.revokedLocker } : {}),
    ...(typeof record.blockedBiometric === 'boolean' ? { blockedBiometric: record.blockedBiometric } : {}),
    ...(typeof record.confiscatedDeposit === 'boolean' ? { confiscatedDeposit: record.confiscatedDeposit } : {}),
    ...(typeof record.incidentNotes === 'string' ? { incidentNotes: record.incidentNotes } : {}),
    ...(typeof record.pardonReason === 'string' ? { pardonReason: record.pardonReason } : {}),
    ...(typeof record.pardonDate === 'string' ? { pardonDate: record.pardonDate } : {}),
    ...(typeof record.pardonedBy === 'string' ? { pardonedBy: record.pardonedBy } : {}),
  };
}

export async function fetchAdminBlacklist(branchId?: string, opts?: { page?: number; limit?: number }): Promise<AdminBlacklistRecord[]> {
  const endpoint = ADMIN_MEMBERS_BLACKLIST_API.LIST;
  const fetchOne = async (page?: number) => {
    const qs = new URLSearchParams();
    if (opts?.limit) qs.set('limit', String(opts.limit));
    if (page && page > 0) qs.set('page', String(page));
    if (branchId && branchId.toUpperCase() !== 'ALL') qs.set('branchId', branchId);
    const raw = await apiFetch<unknown>(`${endpoint}${qs.toString() ? `?${qs.toString()}` : ''}`);
    if (raw && typeof raw === 'object' && 'success' in raw && (raw as { success?: boolean }).success === false) {
      const errObj = raw as { message?: unknown; errorCode?: string; statusCode?: number; requestId?: string };
      throw new ApiResponseError(typeof errObj.message === 'string' && errObj.message.trim().length > 0 ? errObj.message : 'Failed to load blacklist records.', { errorCode: errObj.errorCode, statusCode: errObj.statusCode, requestId: errObj.requestId });
    }
    const meta = raw && typeof raw === 'object' && 'meta' in raw ? (raw as { meta?: { total?: number; totalPages?: number; hasNextPage?: boolean } }).meta : undefined;
    const payload = parseApiResponseData(normalizeArrayEnvelope(raw), AdminBlacklistApiResponseSchema);
    return { items: payload.map((r) => mapBlacklistRecord(r as Record<string, unknown>)), meta };
  };
  if (opts?.page && opts.page > 0) return (await fetchOne(opts.page)).items;
  const MAX_PAGES = 50;
  const first = await fetchOne(1);
  const byId = new Map<string, AdminBlacklistRecord>();
  for (const r of first.items) byId.set(r.id, r);
  const limit = opts?.limit && opts.limit > 0 ? opts.limit : 100;
  const hasExplicitTotal = typeof first.meta?.totalPages === 'number' || typeof first.meta?.total === 'number';
  const totalPages = Math.min(MAX_PAGES, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  if (first.items.length === 0 || first.meta?.hasNextPage === false || (!hasExplicitTotal && first.items.length < limit)) {
    return Array.from(byId.values());
  }
  for (let p = 2; p <= totalPages; p++) {
    const next = await fetchOne(p);
    if (next.items.length === 0) break;
    for (const r of next.items) byId.set(r.id, r);
    if (next.meta?.hasNextPage === false || next.items.length < limit) break;
  }
  return Array.from(byId.values());
}

export async function createAdminBlacklistEntry(payload: {
  branchId?: string;
  studentName: string;
  phone: string;
  reason: string;
  blacklistedBy: string;
  previousSeat?: string;
  category?: string;
  banScope?: string;
  banDuration?: string;
  banValidUntil?: string;
  incidentDate?: string;
  incidentLocation?: string;
  firRefNo?: string;
  revokedSeat?: boolean;
  revokedLocker?: boolean;
  blockedBiometric?: boolean;
  confiscatedDeposit?: boolean;
  incidentNotes?: string;
}, idempotencyKey: string): Promise<AdminBlacklistRecord> {
  const endpoint = ADMIN_MEMBERS_BLACKLIST_API.LIST;
  const res = await apiFetch<{ success?: boolean; data?: Record<string, unknown>; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(endpoint, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new ApiResponseError(res.message || 'Failed to create blacklist entry', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
  }
  const data = res && typeof res === 'object' && 'data' in res && res.data ? res.data : (res as Record<string, unknown>);
  return mapBlacklistRecord(data);
}

export async function revokeAdminBlacklistEntry(id: string, pardonReason: string | undefined, idempotencyKey: string): Promise<void> {
  const endpoint = ADMIN_MEMBERS_BLACKLIST_API.REVOKE(id);
  const res = await apiFetch<{ success?: boolean; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(endpoint, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ pardonReason: pardonReason?.trim() || 'Administrative pardon' }),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new ApiResponseError(res.message || 'Failed to revoke blacklist entry', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
  }
}

/** Feature-scoped TanStack Query keys for admin_blacklist. Keep server-state cache ownership inside this feature. */

