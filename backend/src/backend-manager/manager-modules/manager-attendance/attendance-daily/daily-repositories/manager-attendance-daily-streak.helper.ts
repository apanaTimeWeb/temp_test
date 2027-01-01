// RESPONSIBILITY: Concern-split helpers for deterministic absent-streak recomputation and server-side overstay fine policy resolution (U25-B04, U25-B05).
// FLOW: ManagerAttendanceDailyRepository -> manager-attendance-daily-streak.helper.ts -> PostgreSQL

import type { EntityManager } from 'typeorm';

/**
 * Recomputes `admin_members.consecutive_absent_days` deterministically from contiguous
 * chronological unexcused ABSENT rows (`deleted_at IS NULL`) up to `referenceDate`,
 * eliminating naive `+1` / `= 0` counter drift on backdated or duplicate updates.
 */
export async function recalculateConsecutiveAbsentDaysTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<number> {
  const rows = (await manager.query(
    `SELECT attendance_date::text AS attendance_date, status::text AS status, COALESCE(excused, false) AS excused
       FROM public.manager_member_attendances
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND deleted_at IS NULL
      ORDER BY attendance_date DESC
      LIMIT 365`,
    [libraryId, branchId, memberId],
  )) as Array<{ attendance_date: string; status: string; excused: boolean }>;

  const holidayDates = new Set<string>();
  const regRows = (await manager.query(
    `SELECT to_regclass('public.admin_holidays')::text AS reg`,
  )) as Array<{ reg?: string | null }>;
  if (regRows[0]?.reg) {
    const hRows = (await manager.query(
      `SELECT holiday_date::text AS holiday_date
         FROM public.admin_holidays
        WHERE library_id = $1::uuid
          AND (branch_id = $2::uuid OR branch_id IS NULL)
          AND is_active = true AND deleted_at IS NULL`,
      [libraryId, branchId],
    )) as Array<{ holiday_date?: string }>;
    for (const h of hRows) { if (h.holiday_date) holidayDates.add(String(h.holiday_date).slice(0, 10)); }
  }
  const isGapOnlyOffDays = (newerMs: number, olderMs: number): boolean => {
    const diffDays = Math.round((newerMs - olderMs) / 86_400_000);
    if (diffDays === 1) return true;
    if (diffDays <= 0 || diffDays > 31) return false;
    for (let d = 1; d < diffDays; d += 1) {
      const mid = new Date(olderMs + d * 86_400_000);
      if (mid.getUTCDay() !== 0 && !holidayDates.has(mid.toISOString().slice(0, 10))) return false;
    }
    return true;
  };
  const byDate = new Map<string, { anyPresent: boolean; anyUnexcusedAbsent: boolean; allHoliday: boolean }>();
  for (const row of rows) {
    const status = String(row.status ?? '').toUpperCase();
    const dateOnly = String(row.attendance_date ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) continue;
    const entry = byDate.get(dateOnly) ?? { anyPresent: false, anyUnexcusedAbsent: false, allHoliday: true };
    const isHoliday = status === 'HOLIDAY' || holidayDates.has(dateOnly);
    if (!isHoliday) entry.allHoliday = false;
    if (status === 'ABSENT' && !row.excused) entry.anyUnexcusedAbsent = true;
    else if (!isHoliday) entry.anyPresent = true;
    byDate.set(dateOnly, entry);
  }
  const orderedDates = Array.from(byDate.keys()).sort((a, b) => (a > b ? -1 : a < b ? 1 : 0));

  let streak = 0;
  let prevDayMs: number | null = null;
  for (const dateOnly of orderedDates) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly);
    if (!match) break;
    const dayMs = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const entry = byDate.get(dateOnly)!;
    if (entry.allHoliday) continue;
    if (entry.anyPresent || !entry.anyUnexcusedAbsent) break;
    if (prevDayMs !== null && !isGapOnlyOffDays(prevDayMs, dayMs)) break;
    streak += 1;
    prevDayMs = dayMs;
  }

  await manager.query(
    `UPDATE public.admin_members
        SET consecutive_absent_days = $4::int, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, memberId, branchId, streak],
  );
  return streak;
}

/**
 * Resolves the canonical tenant overstay fine amount (minor units) from
 * `public.admin_library_pricing_rules` (`config` JSONB) when that table exists.
 * Returns `null` if no overstay fine policy is configured (never fabricates a rate).
 */
export async function resolveOverstayFinePolicyMinorTx(
  manager: EntityManager,
  libraryId: string,
): Promise<number | null> {
  const regRows = (await manager.query(
    `SELECT to_regclass('public.admin_library_pricing_rules')::text AS reg`,
  )) as Array<{ reg?: string | null }>;
  if (!regRows[0]?.reg) return null;

  const rows = (await manager.query(
    `SELECT config FROM public.admin_library_pricing_rules
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      ORDER BY updated_at DESC NULLS LAST LIMIT 1`,
    [libraryId],
  )) as Array<{ config?: Record<string, unknown> | null }>;

  const cfg = rows[0]?.config;
  if (!cfg || typeof cfg !== 'object') return null;
  const raw = cfg.overstayFineMinor ?? cfg.overstay_fine_minor ?? cfg.overstay_rate_minor;
  const parsed = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}
