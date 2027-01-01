import type {
  ManagerMembersDirectoryQueryParams,
  ManagerMembersDirectoryRecord,
  ManagerMembersDirectoryTab,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';

export type ManagerDirectoryFilterInput = {
  page?: number; limit?: number; plan?: string; shift?: string; gender?: string;
  expiringWithinDays?: number; joinDateFrom?: string; joinDateTo?: string;
};

export type ManagerDirectoryMetaSummary = { totalCount: number; activeCount: number; expiredCount: number; suspendedCount: number };

export function resolveDirectoryProfileQuery(intent: { id?: string; smartId?: string; name?: string; phone?: string }): string {
  return (intent.id ?? intent.smartId ?? intent.name ?? intent.phone ?? '').trim();
}

export function mapDirectoryTabToBackendStatus(tab: ManagerMembersDirectoryTab): string | undefined {
  if (tab === 'Active Members') return 'ACTIVE';
  if (tab === 'Expired Members') return 'EXPIRED';
  if (tab === 'Suspended Members') return 'SUSPENDED';
  return undefined;
}

export function buildDirectoryListParams(tab: ManagerMembersDirectoryTab, search: string, f: ManagerDirectoryFilterInput): ManagerMembersDirectoryQueryParams {
  const q = search.trim();
  const status = mapDirectoryTabToBackendStatus(tab);
  return {
    page: Math.max(1, f.page ?? 1),
    limit: Math.min(100, Math.max(1, f.limit ?? 10)),
    ...(q ? { search: q } : {}),
    ...(status ? { status } : {}),
    ...(f.plan && f.plan !== 'all' ? { plan: f.plan } : {}),
    ...(f.shift && f.shift !== 'all' ? { shift: f.shift } : {}),
    ...(f.gender && f.gender !== 'all' ? { gender: f.gender } : {}),
    ...(f.expiringWithinDays !== undefined ? { expiringWithinDays: f.expiringWithinDays } : {}),
    ...(f.joinDateFrom ? { joinDateFrom: f.joinDateFrom } : {}),
    ...(f.joinDateTo ? { joinDateTo: f.joinDateTo } : {}),
  };
}

export function parseDirectoryMetaSummary(meta: unknown, fallbackCount: number): { total: number; summary: ManagerDirectoryMetaSummary | null } {
  const rawMeta = meta as { total?: number; summary?: Partial<ManagerDirectoryMetaSummary> } | undefined;
  const rs = rawMeta?.summary;
  const valid = rs && ['totalCount', 'activeCount', 'expiredCount', 'suspendedCount'].every((k) => {
    const v = rs[k as keyof ManagerDirectoryMetaSummary];
    return typeof v === 'number' && Number.isFinite(v);
  });
  return {
    total: typeof rawMeta?.total === 'number' && Number.isFinite(rawMeta.total) ? rawMeta.total : fallbackCount,
    summary: valid ? (rs as ManagerDirectoryMetaSummary) : null,
  };
}

function normalizeMemberStatus(rawStatus: unknown): ManagerMembersDirectoryRecord['status'] {
  const st = String(rawStatus ?? 'ACTIVE').trim().toUpperCase();
  if (st === 'EXPIRED') return 'Expired';
  if (st === 'SUSPENDED') return 'Suspended';
  if (st === 'BLOCKED') return 'Blocked';
  if (st === 'ON_LEAVE') return 'On Leave';
  if (st === 'PENDING') return 'Pending';
  return 'Active';
}

export function mapManagerDirectoryRows(data: unknown): ManagerMembersDirectoryRecord[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    return {
      id: String(r.id ?? ''),
      smartId: r.memberCode ? String(r.memberCode) : r.smartId ? String(r.smartId) : undefined,
      name: String(r.name ?? 'Member'),
      phone: String(r.phone ?? '—'),
      email: String(r.email ?? '—'),
      type: String(r.planName ?? r.type ?? r.category ?? 'Standard'),
      status: normalizeMemberStatus(r.status),
      joinDate: String(r.joinDate ?? '').slice(0, 10),
      expiryDate: String(r.expiryDate ?? '').slice(0, 10),
      seat: r.seatNumber ? String(r.seatNumber) : r.seat ? String(r.seat) : undefined,
      shift: r.shiftName ? String(r.shiftName) : r.shift ? String(r.shift) : undefined,
      floor: r.floor ? String(r.floor) : undefined,
      locker: r.lockerNumber ? String(r.lockerNumber) : r.locker ? String(r.locker) : undefined,
      address: typeof r.address === 'string' && r.address ? r.address : undefined,
      dob: typeof r.dob === 'string' && r.dob ? r.dob.slice(0, 10) : undefined,
      gender: typeof r.gender === 'string' && r.gender ? r.gender : undefined,
      department: typeof r.department === 'string' && r.department ? r.department : undefined,
      college: typeof r.college === 'string' && r.college ? r.college : undefined,
      preparationFor: typeof r.preparationFor === 'string' && r.preparationFor ? r.preparationFor : undefined,
      guardian: typeof r.guardian === 'string' && r.guardian ? r.guardian : undefined,
      emergencyContact: typeof r.emergencyContact === 'string' && r.emergencyContact ? r.emergencyContact : undefined,
      remarks: typeof r.remarks === 'string' && r.remarks ? r.remarks : undefined,
      referralPoints: typeof r.referralPoints === 'number' ? r.referralPoints : undefined,
      referredBy: typeof r.referredBy === 'string' && r.referredBy ? r.referredBy : undefined,
      photoUrl: typeof r.photoUrl === 'string' && r.photoUrl.trim() ? r.photoUrl.trim() : null,
      isFrozen: typeof r.isFrozen === 'boolean' ? r.isFrozen : undefined,
      securityDeposit: typeof r.securityDeposit === 'number' ? r.securityDeposit : undefined,
      securityDepositMinor: typeof r.securityDepositMinor === 'number' ? r.securityDepositMinor : undefined,
      feeStatus: typeof r.feeStatus === 'string' && r.feeStatus.trim() ? r.feeStatus.trim().toUpperCase() : undefined,
      dueFeeMinor: typeof r.dueFeeMinor === 'number' && Number.isFinite(r.dueFeeMinor) ? Math.max(0, Math.trunc(r.dueFeeMinor)) : undefined,
      documents: Array.isArray(r.documents) ? (r.documents as ManagerMembersDirectoryRecord['documents']) : undefined,
    };
  });
}
