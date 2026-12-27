// RESPONSIBILITY: Module-local helper for recording ACTIVE/RELEASED rows in manager_seat_allocation_history.
// FLOW: admin-members-directory-write.repository.ts -> seat-history.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';

const TENANT_TODAY_SQL = `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), (NOW() AT TIME ZONE 'Asia/Kolkata')::date)`;

export async function closeActiveSeatHistoryTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  businessDate?: string,
): Promise<void> {
  const effectiveDateSql = businessDate ? `$4::date` : TENANT_TODAY_SQL;
  const params = businessDate ? [libraryId, branchId, memberId, businessDate] : [libraryId, branchId, memberId];
  await manager.query(
    `UPDATE public.manager_seat_allocation_history
        SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
            occupied_till = ${effectiveDateSql},
            duration_days = GREATEST(0, (${effectiveDateSql} - occupied_from)),
            updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
    params,
  );
}

export async function insertActiveSeatHistoryTx(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly seatId: string;
    readonly memberId: string;
    readonly shiftId: string | null;
    readonly lockerId: string | null;
    readonly planId: string | null;
    readonly startDate: string | null;
    readonly endDate: string | null;
    readonly reason: string;
  },
): Promise<void> {
  const occupiedFromSql = input.startDate ? `$8::date` : `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), (NOW() AT TIME ZONE 'Asia/Kolkata')::date)`;
  await manager.query(
    `INSERT INTO public.manager_seat_allocation_history (
       id, library_id, branch_id, seat_id, member_id, shift_id, locker_id,
       occupied_from, duration_days, reason, status
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid,
       ${occupiedFromSql},
       GREATEST(1, COALESCE(
         CASE WHEN $9::date IS NOT NULL THEN ($9::date - ${occupiedFromSql}) ELSE NULL END,
         (SELECT p.duration_days FROM public.admin_membership_plans p WHERE p.library_id = $2::uuid AND p.id = $10::uuid AND p.deleted_at IS NULL LIMIT 1),
         30
       )),
       $11,
       'ACTIVE'::public.manager_seat_allocation_history_status_enum
     )`,
    [
      randomUUID(),
      input.libraryId,
      input.branchId,
      input.seatId,
      input.memberId,
      input.shiftId,
      input.lockerId,
      input.startDate,
      input.endDate,
      input.planId,
      input.reason,
    ],
  );
}
