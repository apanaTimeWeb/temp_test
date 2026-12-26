import { ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_shifts/shifts_management/constants/admin_shifts_management.constants';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { displayValue } from '@/lib/display_value';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function mapShiftRow(
  r: Record<string, unknown>,
  branchNameById: Map<string, string>,
  fallbackBranchName: string | undefined,
): AdminShiftsShift {
  const resolvedRupees =
    r.monthlyFeeMinor !== undefined ? Math.round(Number(r.monthlyFeeMinor) / 100)
      : r.feeMinor !== undefined ? Math.round(Number(r.feeMinor) / 100)
      : typeof r.feeRupees === 'number' ? r.feeRupees : undefined;
  const branchId = typeof r.branchId === 'string' ? r.branchId : '';
  const currency = typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim() : ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY;
  return {
    id: String(r.id ?? ''),
    name: displayValue(r.name),
    startTime: String(r.startTime ?? '06:00'),
    endTime: String(r.endTime ?? '12:00'),
    capacity: Number(r.capacity ?? 0),
    occupancy: Number(r.occupancy ?? 0),
    active: r.active !== false && String(r.status ?? 'ACTIVE').toUpperCase() !== 'INACTIVE',
    branchName: String(r.branchName ?? branchNameById.get(branchId) ?? fallbackBranchName ?? ''),
    ...(branchId ? { branchId } : {}),
    ...(resolvedRupees !== undefined ? { monthlyPrice: resolvedRupees } : {}),
    currency,
  };
}

export function resolveShiftBranchId(selectedBranchId: string | undefined, fallbackBranchId: string | undefined): string | undefined {
  const normalized = selectedBranchId?.trim();
  return (normalized && normalized.toUpperCase() !== 'ALL' ? normalized : undefined) ?? fallbackBranchId;
}

export function buildShiftCreatePayload(shift: AdminShiftsShift, branchId: string | undefined) {
  return {
    ...(branchId && UUID_PATTERN.test(branchId) ? { branchId } : {}),
    name: shift.name,
    startTime: shift.startTime,
    endTime: shift.endTime,
    capacity: shift.capacity,
    monthlyFeeMinor: Math.max(0, Math.round((shift.monthlyPrice ?? 0) * 100)),
  };
}
