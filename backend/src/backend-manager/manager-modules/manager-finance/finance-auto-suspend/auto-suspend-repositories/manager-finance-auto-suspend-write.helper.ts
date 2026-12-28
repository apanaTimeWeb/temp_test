// RESPONSIBILITY: Transactional guards for blacklist checks, active payment promises, and shift-aware seat release.
// FLOW: ManagerFinanceAutoSuspendRepository -> manager-finance-auto-suspend-write.helper.ts -> PostgreSQL

import { ManagerFinanceAutoSuspendConflictException } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';

import type { EntityManager } from 'typeorm';

export async function assertMemberNotBlacklistedTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  phone: string | null | undefined,
  businessDate: string,
): Promise<void> {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date)
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
        AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text))
      LIMIT 1`,
    [libraryId, memberId, branchId, digits, businessDate],
  )) as Array<{ id: string }>;
  if (rows.length > 0) {
    throw new ManagerFinanceAutoSuspendConflictException('Blacklisted member cannot be reinstated');
  }
}

export async function assertNoActivePaymentPromiseTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  businessDate: string,
): Promise<void> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status::text = 'PENDING' AND promised_amount_minor > 0
        AND expected_date >= $4::date AND expected_date <= ($4::date + 30)
        AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId, memberId, businessDate],
  )) as Array<{ id: string }>;
  if (rows.length > 0) {
    throw new ManagerFinanceAutoSuspendConflictException('Member has an active payment promise and cannot be auto-suspended');
  }
}

export async function releaseSeatIfUnsharedTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  seatId: string,
  businessDate: string,
): Promise<void> {
  await manager.query(
    `UPDATE public.admin_seats s
        SET status = 'FREE'::public.admin_seats_status_enum,
            revision = s.revision + 1, updated_at = NOW()
      WHERE s.library_id = $1::uuid AND s.branch_id = $3::uuid AND s.id = $2::uuid AND s.deleted_at IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM public.admin_members other
           WHERE other.library_id = $1::uuid AND other.branch_id = $3::uuid AND other.seat_id = $2::uuid
             AND other.id <> $4::uuid AND other.status::text = 'ACTIVE' AND other.deleted_at IS NULL
        )`,
    [libraryId, seatId, branchId, memberId],
  );
  await manager.query(
    `UPDATE public.manager_seat_allocation_history
        SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
            occupied_till = $4::date, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $3::uuid AND member_id = $2::uuid
        AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
    [libraryId, memberId, branchId, businessDate],
  );
}
