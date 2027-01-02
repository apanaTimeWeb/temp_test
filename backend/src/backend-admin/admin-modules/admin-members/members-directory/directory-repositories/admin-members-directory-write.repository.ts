// RESPONSIBILITY: Parameterized write SQL queries for admin_members, resource claims, ledger, audit_logs, and outbox_events.
// FLOW: AdminMembersDirectoryRepository -> write.repository.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';
import { ADMIN_MEMBERS_DIRECTORY_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { AdminMembersDirectoryConflictException, AdminMembersDirectoryTransactionFailedException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import { mapMemberRow } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { assertAdminApplicantNotBlacklisted } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-blacklist.helper.js';
import { closeActiveSeatHistoryTx, insertActiveSeatHistoryTx } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-seat-history.helper.js';
import { syncSubscriptionOnMemberUpdate } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-subscription-sync.helper.js';
import type { EntityManager } from 'typeorm';
import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type { MemberAuditLogInput, MemberCreateInput, MemberOutboxEventInput, MemberSqlRow, MemberUpdatePatch } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

const MEMBER_RETURNING_COLS = `
  id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  master_user_id::text AS master_user_id, member_code, name, email, phone,
  plan_id::text AS plan_id, shift_id::text AS shift_id, seat_id::text AS seat_id,
  locker_id::text AS locker_id, enquiry_id::text AS enquiry_id, category, department,
  status::text AS status, fee_status::text AS fee_status, join_date::text AS join_date, expiry_date::text AS expiry_date,
  total_paid_minor::text AS total_paid_minor, due_fee_minor::text AS due_fee_minor,
  currency, consecutive_absent_days, created_at`;

function assertDirectoryPlanShiftEligibility(
  plan: { name?: string | null; applicable_shift_ids?: unknown; shift_selection_mode?: string | null },
  shiftId: string | null | undefined,
): void {
  const mode = (plan.shift_selection_mode ?? 'ALL_SHIFTS').trim().toUpperCase();
  const bound = Array.isArray(plan.applicable_shift_ids)
    ? plan.applicable_shift_ids.map((x) => String(x ?? '').trim()).filter(Boolean)
    : [];
  if (bound.length === 0 || mode === 'ALL_SHIFTS') return;
  if (!shiftId) {
    throw new AdminMembersDirectoryConflictException(
      `Selected plan "${plan.name ?? ''}" requires a matching shift to be assigned`,
    );
  }
  if (mode === 'ALL_COMBO' && bound.length > 1) {
    throw new AdminMembersDirectoryConflictException(
      `Selected plan "${plan.name ?? ''}" is a multi-shift combo bundle and cannot be assigned to a single shift`,
    );
  }
  if (!bound.includes(shiftId.trim())) {
    throw new AdminMembersDirectoryConflictException(
      `Selected plan "${plan.name ?? ''}" is not eligible for the selected shift`,
    );
  }
}

export async function insertMemberAndClaimResources(manager: EntityManager, input: MemberCreateInput): Promise<AdminMembersDirectoryDomain> {
  await assertAdminApplicantNotBlacklisted(manager, input.libraryId, input.branchId, input.phone);
  if (input.planId) {
    const pRows = (await manager.query(
      `SELECT id::text AS id, name, applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [input.libraryId, input.planId],
    )) as Array<{ id: string; name?: string | null; applicable_shift_ids?: unknown; shift_selection_mode?: string | null }>;
    if (!pRows[0]) throw new AdminMembersDirectoryConflictException('Referenced plan not found');
    assertDirectoryPlanShiftEligibility(pRows[0], input.shiftId);
  }
  if (input.shiftId) {
    const sRows = (await manager.query(`SELECT id::text AS id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`, [input.libraryId, input.branchId, input.shiftId])) as Array<{ id: string }>;
    if (!sRows[0]) throw new AdminMembersDirectoryConflictException('Referenced shift not found in branch');
  }
  const memberId = randomUUID();
  const memberCode = `MEM-${randomBytes(3).toString('hex').toUpperCase()}`;
  const feeStatus = input.dueFeeMinor > 0 ? 'DUE' : 'PAID';

  const rows = extractReturningRows(await manager.query(
    `INSERT INTO public.admin_members
       (id, library_id, branch_id, member_code, name, email, phone, plan_id, shift_id, seat_id, locker_id, enquiry_id,
        category, department, status, fee_status, join_date, expiry_date, total_paid_minor, due_fee_minor, currency, consecutive_absent_days, revision)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8::uuid, $9::uuid, $10::uuid, $11::uuid, $12::uuid,
             $13, $14, 'ACTIVE'::public.admin_members_status_enum, $15::public.admin_members_fee_status_enum,
             $16::date, $17::date, $18::bigint, $19::bigint, $20, 0, 0)
     RETURNING ${MEMBER_RETURNING_COLS}`,
    [memberId, input.libraryId, input.branchId, memberCode, input.name, input.email, input.phone, input.planId, input.shiftId, input.seatId, input.lockerId, input.enquiryId, input.category, input.department, feeStatus, input.joinDate, input.expiryDate, String(input.totalPaidMinor), String(input.dueFeeMinor), input.currency],
  )) as MemberSqlRow[];
  if (!rows[0]) throw new AdminMembersDirectoryTransactionFailedException();

  if (input.seatId) {
    const seatRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'FREE'::public.admin_seats_status_enum AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.branchId, input.seatId],
    )) as Array<{ id: string }>;
    if (!seatRows[0]) throw new AdminMembersDirectoryConflictException('Requested seat is unavailable');
    await insertActiveSeatHistoryTx(manager, {
      libraryId: input.libraryId, branchId: input.branchId, seatId: input.seatId, memberId,
      shiftId: input.shiftId, lockerId: input.lockerId, planId: input.planId,
      startDate: input.joinDate, endDate: input.expiryDate, reason: 'Admin Admission',
    });
  }
  if (input.lockerId) {
    const lockerRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $4::uuid,
              allotted_date = COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE),
              expiry_date = $5::date, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'FREE'::public.admin_lockers_status_enum AND allotted_member_id IS NULL AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.branchId, input.lockerId, memberId, input.expiryDate],
    )) as Array<{ id: string }>;
    if (!lockerRows[0]) throw new AdminMembersDirectoryConflictException('Requested locker is unavailable');
  }
  if (input.enquiryId) {
    const enqRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_enquiries SET status = 'CONVERTED', converted_member_id = $4::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status::text <> 'CONVERTED' AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.branchId, input.enquiryId, memberId],
    )) as Array<{ id: string }>;
    if (!enqRows[0]) throw new AdminMembersDirectoryConflictException('Referenced enquiry could not be converted');
  }
  if (BigInt(input.totalPaidMinor) > 0n) {
    const lockedDayRows = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [input.libraryId, input.branchId, input.joinDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedDayRows.length > 0) {
      throw new AdminMembersDirectoryConflictException('Daily settlement for this date is APPROVED and locked; enrollment payments cannot be recorded.');
    }
    const receiptNo = `RCP-ADM-${randomBytes(4).toString('hex').toUpperCase()}`;
    await manager.query(
      `INSERT INTO public.admin_payments (id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, NULL, $6::date, $7::bigint, 0, $8, 'CASH'::public.admin_payments_mode_enum, NULL, 'Admin Directory', 'PAID'::public.admin_payments_status_enum, 'Initial enrollment payment', 0)`,
      [randomUUID(), input.libraryId, input.branchId, receiptNo, memberId, input.joinDate, String(input.totalPaidMinor), input.currency],
    );
    await manager.query(`INSERT INTO public.ledger_entries (id, library_id, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5), ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`, [randomUUID(), input.libraryId, randomUUID(), String(input.totalPaidMinor), input.currency, randomUUID()]);
  }
  const totalFeeMinor = BigInt(input.totalPaidMinor) + BigInt(input.dueFeeMinor);
  await manager.query(
    `INSERT INTO public.manager_member_subscriptions (id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date, base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date, $9::bigint, 0, $9::bigint, $10::bigint, $11::bigint, $12, 'ACTIVE'::public.manager_member_subscriptions_status_enum)`,
    [randomUUID(), input.libraryId, input.branchId, memberId, input.planId, input.shiftId, input.joinDate, input.expiryDate, totalFeeMinor.toString(), String(input.totalPaidMinor), String(input.dueFeeMinor), input.currency],
  );
  if (BigInt(input.dueFeeMinor) > 0n) {
    await manager.query(`INSERT INTO public.ledger_entries (id, library_id, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $4::bigint, $5), ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`, [randomUUID(), input.libraryId, randomUUID(), String(input.dueFeeMinor), input.currency, randomUUID()]);
  }
  return mapMemberRow(rows[0]);
}

export async function updateMemberRecord(manager: EntityManager, libraryId: string, memberId: string, patch: MemberUpdatePatch, branchId?: string): Promise<AdminMembersDirectoryDomain | null> {
  const curRows = (await manager.query(
    `SELECT branch_id::text AS branch_id, seat_id::text AS seat_id, locker_id::text AS locker_id,
            shift_id::text AS shift_id, plan_id::text AS plan_id, expiry_date::text AS expiry_date
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ branch_id: string; seat_id: string | null; locker_id: string | null; shift_id: string | null; plan_id: string | null; expiry_date: string | null }>;
  const cur = curRows[0];
  if (!cur) return null;
  const nextPlanId = patch.planId ?? cur.plan_id;
  const nextShiftId = patch.shiftId ?? cur.shift_id;
  let feeDeltaMinor = 0n;
  if (patch.planId && patch.planId !== cur.plan_id) {
    const priceRows = (await manager.query(
      `SELECT id::text AS id, COALESCE(price_minor, 0)::bigint::text AS price_minor
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = ANY($2::uuid[])`,
      [libraryId, cur.plan_id ? [cur.plan_id, patch.planId] : [patch.planId]],
    )) as Array<{ id: string; price_minor: string }>;
    const oldP = cur.plan_id ? BigInt(priceRows.find((r) => r.id === cur.plan_id)?.price_minor ?? '0') : 0n;
    const newP = BigInt(priceRows.find((r) => r.id === patch.planId)?.price_minor ?? '0');
    if (newP > oldP) {
      feeDeltaMinor += newP - oldP;
      if (!patch.acknowledgeFeeDelta) {
        throw new AdminMembersDirectoryConflictException('Upgrading to a higher-priced plan requires fee-difference confirmation (acknowledgeFeeDelta: true) or processing via Renewals.');
      }
    }
  }
  if (patch.shiftId && patch.shiftId !== cur.shift_id) {
    const shPrices = (await manager.query(
      `SELECT id::text AS id, COALESCE(monthly_price_minor, 0)::bigint::text AS price_minor
         FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[])`,
      [libraryId, cur.branch_id, cur.shift_id ? [cur.shift_id, patch.shiftId] : [patch.shiftId]],
    )) as Array<{ id: string; price_minor: string }>;
    const oldS = cur.shift_id ? BigInt(shPrices.find((r) => r.id === cur.shift_id)?.price_minor ?? '0') : 0n;
    const newS = BigInt(shPrices.find((r) => r.id === patch.shiftId)?.price_minor ?? '0');
    if (newS > oldS) {
      feeDeltaMinor += newS - oldS;
      if (!patch.acknowledgeFeeDelta) {
        throw new AdminMembersDirectoryConflictException('Upgrading to a higher-priced shift requires fee-difference confirmation (acknowledgeFeeDelta: true) or processing via Renewals.');
      }
    }
  }
  if (patch.planId || (patch.shiftId && nextPlanId)) {
    const planActiveGuard = patch.planId && patch.planId !== cur.plan_id ? ` AND UPPER(COALESCE(status::text, 'ACTIVE')) = 'ACTIVE'` : '';
    const pRows = (await manager.query(
      `SELECT id::text AS id, name, applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL${planActiveGuard} LIMIT 1`,
      [libraryId, nextPlanId],
    )) as Array<{ id: string; name?: string | null; applicable_shift_ids?: unknown; shift_selection_mode?: string | null }>;
    if (patch.planId && !pRows[0]) throw new AdminMembersDirectoryConflictException('Referenced active plan not found');
    if (pRows[0]) assertDirectoryPlanShiftEligibility(pRows[0], nextShiftId);
  }
  if (patch.shiftId) {
    const shiftActiveGuard = patch.shiftId !== cur.shift_id ? ` AND COALESCE(active, true) = true` : '';
    const sRows = (await manager.query(`SELECT id::text AS id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL${shiftActiveGuard} LIMIT 1`, [libraryId, cur.branch_id, patch.shiftId])) as Array<{ id: string }>;
    if (!sRows[0]) throw new AdminMembersDirectoryConflictException('Referenced active shift not found in branch');
  }
  if (patch.seatId !== undefined && patch.seatId !== cur.seat_id) {
    if (cur.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid AND status::text IN ('OCCUPIED', 'EXPIRING') AND deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_members o
               WHERE o.library_id = $1::uuid AND o.seat_id = $2::uuid AND o.id <> $3::uuid
                 AND o.status::text IN ('ACTIVE', 'PENDING', 'SUSPENDED') AND o.deleted_at IS NULL
            )`,
        [libraryId, cur.seat_id, memberId],
      );
      await closeActiveSeatHistoryTx(manager, libraryId, cur.branch_id, memberId);
    }
    if (patch.seatId) {
      const seatRows = extractReturningRows(await manager.query(`UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'FREE'::public.admin_seats_status_enum AND deleted_at IS NULL RETURNING id::text AS id`, [libraryId, cur.branch_id, patch.seatId])) as Array<{ id: string }>;
      if (!seatRows[0]) throw new AdminMembersDirectoryConflictException('Requested seat is unavailable');
      await insertActiveSeatHistoryTx(manager, {
        libraryId, branchId: cur.branch_id, seatId: patch.seatId, memberId,
        shiftId: patch.shiftId ?? cur.shift_id ?? null,
        lockerId: patch.lockerId !== undefined ? patch.lockerId : cur.locker_id,
        planId: patch.planId ?? cur.plan_id ?? null,
        startDate: null, endDate: patch.expiryDate ?? cur.expiry_date ?? null, reason: 'Admin Seat Change',
      });
    }
  }
  if (patch.lockerId !== undefined && patch.lockerId !== cur.locker_id) {
    if (cur.locker_id) {
      await manager.query(`UPDATE public.admin_lockers SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND id = $2::uuid AND allotted_member_id = $3::uuid AND deleted_at IS NULL`, [libraryId, cur.locker_id, memberId]);
    }
    if (patch.lockerId) {
      const lockerRows = extractReturningRows(await manager.query(`UPDATE public.admin_lockers SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $4::uuid, allotted_date = COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE), expiry_date = $5::date, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'FREE'::public.admin_lockers_status_enum AND allotted_member_id IS NULL AND deleted_at IS NULL RETURNING id::text AS id`, [libraryId, cur.branch_id, patch.lockerId, memberId, patch.expiryDate ?? cur.expiry_date])) as Array<{ id: string }>;
      if (!lockerRows[0]) throw new AdminMembersDirectoryConflictException('Requested locker is unavailable');
    }
  }
  const hasSeat = patch.seatId !== undefined;
  const hasLocker = patch.lockerId !== undefined;
  const rows = extractReturningRows(await manager.query(
    `UPDATE public.admin_members
        SET name = COALESCE($3, name), phone = COALESCE($4, phone), plan_id = COALESCE($5::uuid, plan_id),
            shift_id = COALESCE($6::uuid, shift_id), seat_id = CASE WHEN $15::boolean THEN $7::uuid ELSE seat_id END,
            locker_id = CASE WHEN $16::boolean THEN $8::uuid ELSE locker_id END,
            status = COALESCE($9::public.admin_members_status_enum, status),
            due_fee_minor = COALESCE(due_fee_minor, 0) + $17::bigint,
            fee_status = CASE WHEN (COALESCE(due_fee_minor, 0) + $17::bigint) > 0 THEN 'DUE'::public.admin_members_fee_status_enum ELSE COALESCE($10::public.admin_members_fee_status_enum, fee_status) END,
            status_changed_at = CASE WHEN status IS DISTINCT FROM COALESCE($9::public.admin_members_status_enum, status) THEN clock_timestamp() ELSE status_changed_at END,
            expiry_date = COALESCE($11::date, expiry_date), category = COALESCE($12, category), department = COALESCE($13, department),
            revision = revision + 1, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($14::uuid IS NULL OR branch_id = $14::uuid) AND deleted_at IS NULL
      RETURNING ${MEMBER_RETURNING_COLS}`,
    [libraryId, memberId, patch.name ?? null, patch.phone ?? null, patch.planId ?? null, patch.shiftId ?? null, patch.seatId ?? null, patch.lockerId ?? null, patch.status ?? null, patch.feeStatus ?? null, patch.expiryDate ?? null, patch.category ?? null, patch.department ?? null, branchId ?? null, hasSeat, hasLocker, feeDeltaMinor.toString()],
  )) as MemberSqlRow[];
  if (!rows[0]) return null;
  if (feeDeltaMinor > 0n) {
    const entryDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'FEE_ADJUSTMENT', $4::uuid, $5::date, $6::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $7::bigint, $8),
              ($9::uuid, $2::uuid, $3::uuid, 'FEE_ADJUSTMENT', $4::uuid, $5::date, $6::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $7::bigint, $8)`,
      [randomUUID(), libraryId, cur.branch_id, memberId, entryDate, journalId, feeDeltaMinor.toString(), rows[0].currency || 'INR', randomUUID()],
    );
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET total_amount_minor = total_amount_minor + $3::bigint,
              due_amount_minor = due_amount_minor + $3::bigint,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = (
          SELECT id FROM public.manager_member_subscriptions
           WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
             AND status::text = 'ACTIVE' AND deleted_at IS NULL
           ORDER BY end_date DESC, created_at DESC LIMIT 1
        )`,
      [libraryId, memberId, feeDeltaMinor.toString(), cur.branch_id],
    );
  }
  await syncSubscriptionOnMemberUpdate(manager, libraryId, cur.branch_id, memberId, patch);
  return mapMemberRow(rows[0]);
}

export async function softDeleteMemberRecord(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<boolean> {
  const prevRows = (await manager.query(
    `SELECT branch_id::text AS branch_id, seat_id::text AS seat_id, COALESCE(due_fee_minor, 0)::text AS due_fee_minor
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ branch_id?: string | null; seat_id?: string | null; due_fee_minor?: string }>;
  const prevBranchId = prevRows[0]?.branch_id ?? branchId ?? null;
  const prevSeatId = prevRows[0]?.seat_id ?? null;
  if (prevRows[0]) {
    if (BigInt(prevRows[0].due_fee_minor ?? '0') > 0n) {
      throw new AdminMembersDirectoryConflictException('Cannot delete member with pending dues; collect or waive dues first');
    }
    const heldRows = (await manager.query(`SELECT id FROM public.admin_security_deposits WHERE library_id = $1::uuid AND member_id = $2::uuid AND status::text = 'HELD' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`, [libraryId, memberId])) as Array<{ id: string }>;
    if (heldRows[0]) throw new AdminMembersDirectoryConflictException('Cannot delete member with a held security deposit; settle or refund the deposit first');
    const unpaidFineRows = (await manager.query(
      `SELECT id FROM public.manager_fines
        WHERE library_id = $1::uuid AND member_id = $2::uuid
          AND status::text IN ('PENDING', 'PARTIAL')
          AND GREATEST(0, amount_minor - COALESCE(paid_minor, 0) - COALESCE(waived_minor, 0)) > 0
          AND deleted_at IS NULL LIMIT 1`,
      [libraryId, memberId],
    )) as Array<{ id: string }>;
    if (unpaidFineRows[0]) throw new AdminMembersDirectoryConflictException('Cannot delete member with unpaid fines; collect or waive fines first');
  }
  const rows = extractReturningRows(await manager.query(
    `UPDATE public.admin_members SET deleted_at = clock_timestamp(), seat_id = NULL, locker_id = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
      RETURNING id::text AS id`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ id: string }>;
  if (!rows[0]) return false;
  if (prevSeatId) {
    await manager.query(
      `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND status::text IN ('OCCUPIED', 'EXPIRING') AND deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.admin_members o
             WHERE o.library_id = $1::uuid AND o.seat_id = $2::uuid AND o.id <> $3::uuid
               AND o.status::text IN ('ACTIVE', 'PENDING', 'SUSPENDED') AND o.deleted_at IS NULL
          )`,
      [libraryId, prevSeatId, memberId],
    );
  }
  if (prevBranchId) {
    await closeActiveSeatHistoryTx(manager, libraryId, prevBranchId, memberId);
  }
  await manager.query(`UPDATE public.admin_lockers SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, lost_key_reported = false, lost_key_fine_minor = 0, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND allotted_member_id = $2::uuid AND deleted_at IS NULL`, [libraryId, memberId]);
  await manager.query(`UPDATE public.manager_member_subscriptions SET status = 'CANCELLED'::public.manager_member_subscriptions_status_enum, deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL`, [libraryId, memberId]);
  return true;
}

export async function insertMemberAuditLog(manager: EntityManager, input: MemberAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceType, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertMemberOutboxEvent(manager: EntityManager, input: MemberOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_MEMBERS_DIRECTORY_EVENT_SCHEMA_VERSION],
  );
}
