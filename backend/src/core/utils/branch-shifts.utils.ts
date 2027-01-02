// RESPONSIBILITY: Core read-only parameterized SQL helper returning active tenant/branch shifts (Rule 92, DRY Core).
// FLOW: manager query controllers/services -> queryActiveBranchShifts -> PostgreSQL (public.admin_shifts)

import type { EntityManager } from 'typeorm';

export interface ActiveBranchShiftItem {
  readonly id: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
}

export async function queryActiveBranchShifts(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<ActiveBranchShiftItem[]> {
  const params: unknown[] = [libraryId];
  let where = `library_id = $1::uuid AND active = true AND deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    where += ` AND branch_id = $${params.length}::uuid`;
  }
  const rows = (await manager.query(
    `SELECT id::text AS id, name, COALESCE(start_time::text, '') AS "startTime", COALESCE(end_time::text, '') AS "endTime"
       FROM public.admin_shifts
      WHERE ${where}
      ORDER BY start_time ASC NULLS LAST, name ASC, id ASC
      LIMIT 100`,
    params,
  )) as Array<{ id: string; name: string; startTime: string; endTime: string }>;
  return rows.map((r) => ({ id: r.id, name: r.name, startTime: r.startTime, endTime: r.endTime }));
}
