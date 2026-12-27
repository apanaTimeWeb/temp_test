// RESPONSIBILITY: Reusable tenant- and branch-scoped holiday date check helper backed by public.admin_holidays (U27-B03, U29-B06).
// FLOW: Attendance daily / monthly / absentee services -> manager-attendance-holiday.helper.ts -> PostgreSQL

import type { EntityManager } from 'typeorm';

export interface ActiveBranchHoliday {
  readonly id: string;
  readonly holidayDate: string;
  readonly name: string;
  readonly holidayType: string;
}

export async function listActiveBranchHolidaysInRange(
  manager: EntityManager,
  libraryId: string,
  branchId: string | null,
  fromDate: string,
  toDate: string,
): Promise<ActiveBranchHoliday[]> {
  const rows = (await manager.query(
    `SELECT id::text AS id, holiday_date::text AS "holidayDate", name, holiday_type AS "holidayType"
       FROM public.admin_holidays
      WHERE library_id = $1::uuid
        AND ($2::uuid IS NULL OR branch_id = $2::uuid OR branch_id IS NULL)
        AND holiday_date >= $3::date AND holiday_date <= $4::date
        AND is_active = true AND deleted_at IS NULL
      ORDER BY holiday_date ASC, id ASC`,
    [libraryId, branchId, fromDate, toDate],
  )) as ActiveBranchHoliday[];
  return rows;
}
