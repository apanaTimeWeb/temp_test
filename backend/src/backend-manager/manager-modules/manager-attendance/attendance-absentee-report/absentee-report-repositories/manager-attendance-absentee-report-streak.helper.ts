// RESPONSIBILITY: Deterministic absent-streak recomputation helper for absentee report mutations.
// FLOW: ManagerAttendanceAbsenteeReportRepository -> manager-attendance-absentee-report-streak.helper.ts -> PostgreSQL

import type { EntityManager } from 'typeorm';

/**
 * Recomputes `admin_members.consecutive_absent_days` from contiguous unexcused ABSENT rows
 * so marking/revoking EXCUSED leave or notifying parents never leaves a stale or corrupted streak.
 */
export async function recalculateAbsenteeStreakTx(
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
    for (const h of hRows) {
      if (h.holiday_date) holidayDates.add(String(h.holiday_date).slice(0, 10));
    }
  }

  const isGapOnlyOffDays = (newerMs: number, olderMs: number): boolean => {
    const diffDays = Math.round((newerMs - olderMs) / 86_400_000);
    if (diffDays === 1) return true;
    if (diffDays <= 0 || diffDays > 31) return false;
    for (let d = 1; d < diffDays; d += 1) {
      const mid = new Date(olderMs + d * 86_400_000);
      const iso = mid.toISOString().slice(0, 10);
      if (mid.getUTCDay() !== 0 && !holidayDates.has(iso)) return false;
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
    if (status === 'ABSENT' && !row.excused) {
      entry.anyUnexcusedAbsent = true;
    } else if (!isHoliday) {
      entry.anyPresent = true;
    }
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
