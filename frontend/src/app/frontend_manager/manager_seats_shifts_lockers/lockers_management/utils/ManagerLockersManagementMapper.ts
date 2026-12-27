import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';

export function extractManagerLockerRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

export function mapManagerLockerRow(raw: unknown): Locker {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const st = String(r.status ?? 'FREE').trim().toUpperCase();
  const status: Locker['status'] =
    st === 'OCCUPIED'
      ? 'Occupied'
      : st === 'EXPIRED'
        ? 'Expired'
        : st === 'MAINTENANCE' || st === 'REPAIR'
          ? 'Maintenance'
          : 'Free';
  const lockerNo = String(r.lockerNumber ?? r.lockerCode ?? r.id ?? '');
  const studentName = r.studentName ? String(r.studentName) : r.student ? String(r.student) : '';
  const resolvedUuid = r.uuid != null ? String(r.uuid) : r.backendId != null ? String(r.backendId) : r.id != null ? String(r.id) : undefined;
  return {
    id: lockerNo,
    ...(resolvedUuid ? { backendId: resolvedUuid } : {}),
    lockerId: lockerNo,
    status,
    assignedTo: studentName,
    studentId: r.smartId ? String(r.smartId) : r.memberCode ? String(r.memberCode) : '',
    assignedSince: r.assignedSince ? String(r.assignedSince).slice(0, 10) : r.allottedDate ? String(r.allottedDate).slice(0, 10) : '',
    keyNumber: r.keyNumber ? String(r.keyNumber) : r.keyNo ? String(r.keyNo) : undefined,
    expiryDate: r.expiryDate ? String(r.expiryDate).slice(0, 10) : r.expiry ? String(r.expiry).slice(0, 10) : undefined,
    seatNo: r.seatNo ? String(r.seatNo) : r.location ? String(r.location) : undefined,
    lostKeyReported: typeof r.lostKeyReported === 'boolean' ? r.lostKeyReported : undefined,
    lostKeyFine: typeof r.lostKeyFine === 'number'
      ? r.lostKeyFine
      : typeof r.lostKeyFineMinor === 'number'
        ? r.lostKeyFineMinor / 100
        : undefined,
    heldDepositMinor: typeof r.heldDepositMinor === 'number' ? r.heldDepositMinor : undefined,
  };
}
