import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';

function normalizeMemberStatus(rawStatus: unknown): ManagerMembersDirectoryRecord['status'] {
  const st = String(rawStatus ?? 'ACTIVE').trim().toUpperCase();
  if (st === 'EXPIRED') return 'Expired';
  if (st === 'SUSPENDED') return 'Suspended';
  if (st === 'BLOCKED') return 'Blocked';
  if (st === 'ON_LEAVE') return 'On Leave';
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
    };
  });
}
