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

  let streak = 0;
  let prevDayMs: number | null = null;
  for (const row of rows) {
    const isUnexcusedAbsent = String(row.status ?? '').toUpperCase() === 'ABSENT' && !row.excused;
    if (!isUnexcusedAbsent) break;
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(row.attendance_date ?? ''));
    if (!match) break;
    const dayMs = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (prevDayMs !== null && Math.round((prevDayMs - dayMs) / 86_400_000) !== 1) break;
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
