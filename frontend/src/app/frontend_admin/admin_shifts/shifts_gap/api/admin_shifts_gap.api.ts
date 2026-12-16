import { ADMIN_SHIFTS_GAP_API } from '@/app/frontend_admin/admin_shifts/shifts_gap/config/admin_shifts_gap.url_config';
import { apiFetch } from '@/lib/api';

export interface AdminShiftsGapDto {
  shiftId: string;
  branchId: string;
  branchName?: string | null;
  shiftName: string;
  startTime: string;
  endTime: string;
  capacity: number;
  occupiedSeats: number;
  vacantSeats: number;
  occupancyPercent: number;
  monthlyPriceMinor?: string;
  currency?: string;
}

export async function fetchAdminShiftsGap(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<AdminShiftsGapDto[]>(`${ADMIN_SHIFTS_GAP_API.LIST}?${params.toString()}`, { method: 'GET' });
}
