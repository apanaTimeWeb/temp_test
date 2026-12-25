// RESPONSIBILITY: Pure mapper and PG error helper for shift capacity gap analytics (Rule 89).
// FLOW: AdminShiftsGapReadRepository | AdminShiftsGapService -> AdminShiftsGapMapper -> domain model

import { Injectable } from '@nestjs/common';

import { ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-constants/admin-shifts-gap.constants.js';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';
import type { AdminShiftsGapDbRow } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-types/admin-shifts-gap.types.js';

/** Extracts a PostgreSQL error code from direct or TypeORM driverError shapes. */
export function extractShiftGapPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

@Injectable()
export class AdminShiftsGapMapper {
  /** Maps a DB shift gap aggregate row into a clamped pure domain object. */
  toDomain(row: AdminShiftsGapDbRow): AdminShiftsGapItemDomain {
    const cap = Math.max(0, Number(row.capacity) || 0);
    const occ = Math.max(0, Number(row.occupied_seats) || 0);
    const vacant = Math.max(0, cap - occ);
    const overbooked = Math.max(0, occ - cap);
    const rawPct = cap > 0 ? Math.round((occ / cap) * 100) : 0;
    const pct = cap > 0 ? Math.min(100, rawPct) : 0;
    return {
      shiftId: row.shift_id,
      branchId: row.branch_id,
      branchName: row.branch_name ?? null,
      shiftName: row.shift_name,
      startTime: row.start_time,
      endTime: row.end_time,
      capacity: cap,
      occupiedSeats: occ,
      vacantSeats: vacant,
      overbookedSeats: overbooked,
      occupancyPercent: pct,
      rawOccupancyPercent: rawPct,
      monthlyPriceMinor: String(row.monthly_price_minor ?? '0'),
      currency: row.currency ?? ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY,
    };
  }
}
