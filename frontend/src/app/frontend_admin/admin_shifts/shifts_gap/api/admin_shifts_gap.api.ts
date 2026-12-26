import { ADMIN_SHIFTS_GAP_API } from '@/app/frontend_admin/admin_shifts/shifts_gap/config/admin_shifts_gap.url_config';
import { apiFetch } from '@/lib/api';
import { z } from 'zod';

export const AdminShiftsGapItemSchema = z.object({
  shiftId: z.string(),
  branchId: z.string(),
  branchName: z.string().nullable().optional(),
  shiftName: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  capacity: z.number(),
  occupiedSeats: z.number(),
  vacantSeats: z.number(),
  occupancyPercent: z.number(),
  monthlyPriceMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
  currency: z.string().optional(),
});

export type AdminShiftsGapDto = z.output<typeof AdminShiftsGapItemSchema>;

export async function fetchAdminShiftsGap(branchId?: string, page = 1, limit = 100, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  const res = await apiFetch<AdminShiftsGapDto[]>(`${ADMIN_SHIFTS_GAP_API.LIST}?${params.toString()}`, {
    method: 'GET',
    ...(signal ? { signal } : {}),
  });
  if (res.success && Array.isArray(res.data)) {
    const validated = z.array(AdminShiftsGapItemSchema).safeParse(res.data);
    if (validated.success) return { ...res, data: validated.data };
  }
  return res;
}
