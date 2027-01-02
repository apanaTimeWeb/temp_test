// RESPONSIBILITY: Member ledger reads (zero swallowed errors) and transactional fee waiver grants.
// FLOW: AdminMembersDirectoryRepository -> ledger.repository.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminMembersDirectoryValidationException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import { formatMemberDateOnly } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { queryMemberById } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-read.repository.js';
import { syncSubscriptionOnWaiverGrant } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-subscription-sync.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMemberLedgerDomain,
  AdminMemberWaiverDomain,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type { MemberWaiverInput } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

export async function queryMemberLedger(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<AdminMemberLedgerDomain | null> {
  const member = await queryMemberById(manager, libraryId, memberId, branchId);
  if (!member) return null;

  const [payments, incidents, auditRows, waivers, attendanceRows] = await Promise.all([
    manager.query(
      `SELECT p.id::text AS id, p.receipt_number, p.payment_date::text AS payment_date,
              p.amount_minor::text AS amount_minor, p.late_fee_minor::text AS late_fee_minor,
              p.currency, p.mode::text AS mode, p.txn_id, p.status::text AS status, p.remark,
              p.plan_name AS plan_name, p.shift_name AS shift_name,
              p.period_start::text AS period_start, p.period_end::text AS period_end
         FROM public.admin_payments p
        WHERE p.library_id = $1::uuid AND p.member_id = $2::uuid AND p.deleted_at IS NULL
        ORDER BY p.payment_date DESC, p.created_at DESC, p.id DESC LIMIT 50`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; receipt_number: string; payment_date: Date | string; amount_minor: string; late_fee_minor: string; currency: string; mode: string; txn_id: string | null; status: string; remark: string | null; plan_name?: string | null; shift_name?: string | null; period_start?: Date | string | null; period_end?: Date | string | null }>>,
    manager.query(
      `SELECT id::text AS id, COALESCE(created_at, now())::text AS occurred_at,
              COALESCE(reason, 'Blacklist / Discipline Flag') AS reason, status::text AS status
         FROM public.admin_blacklist_entries
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
        ORDER BY created_at DESC, id DESC LIMIT 25`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; occurred_at: string; reason: string; status: string }>>,
    manager.query(
      `SELECT id::text AS id, operation, outcome, detail, old_value, new_value, occurred_at::text AS occurred_at
         FROM public.audit_logs
        WHERE library_id = $1::uuid AND resource_id = $2::text
        ORDER BY occurred_at DESC, id DESC LIMIT 30`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; operation: string; outcome: string; detail: string | null; old_value?: Record<string, unknown> | null; new_value?: Record<string, unknown> | null; occurred_at: string }>>,
    manager.query(
      `SELECT id::text AS id, receipt_number, granted_at::date::text AS granted_date,
              category, amount_minor::text AS amount_minor, currency, reason, status
         FROM public.admin_member_waivers
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
        ORDER BY granted_at DESC, id DESC LIMIT 50`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; receipt_number: string; granted_date: Date | string; category: string; amount_minor: string; currency: string; reason: string; status: string }>>,
    manager.query(
      `SELECT a.id::text AS id, a.attendance_date::text AS attendance_date, a.status::text AS status,
              a.in_time, a.out_time, a.check_in_method::text AS check_in_method,
              a.is_overstay, a.overstay_minutes, a.excused, a.leave_reason,
              sh.name AS shift_name, st.seat_code AS seat_number
         FROM public.manager_member_attendances a
         LEFT JOIN public.admin_shifts sh ON sh.id = a.shift_id AND sh.library_id = a.library_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats st ON st.id = a.seat_id AND st.library_id = a.library_id AND st.deleted_at IS NULL
        WHERE a.library_id = $1::uuid AND a.member_id = $2::uuid AND ($3::uuid IS NULL OR a.branch_id = $3::uuid) AND a.deleted_at IS NULL
        ORDER BY a.attendance_date DESC, a.created_at DESC, a.id DESC LIMIT 60`,
      [libraryId, memberId, branchId ?? null],
    ) as Promise<Array<{ id: string; attendance_date: Date | string; status: string; in_time: string | null; out_time: string | null; check_in_method: string; is_overstay: boolean; overstay_minutes: number; excused: boolean; leave_reason: string | null; shift_name: string | null; seat_number: string | null }>>,
  ]);

  return {
    memberId: member.id,
    totalPaidMinor: member.totalPaidMinor,
    dueFeeMinor: member.dueFeeMinor,
    currency: member.currency,
    payments: payments.map((p) => ({
      id: p.id, receiptNumber: p.receipt_number, date: formatMemberDateOnly(p.payment_date),
      amountMinor: p.amount_minor, lateFeeMinor: p.late_fee_minor, currency: p.currency,
      mode: p.mode, ref: p.txn_id, status: p.status, remark: p.remark,
      planName: p.plan_name ?? null,
      shiftName: p.shift_name ?? null,
      periodStart: p.period_start ? formatMemberDateOnly(p.period_start) : null,
      periodEnd: p.period_end ? formatMemberDateOnly(p.period_end) : null,
    })),
    waivers: waivers.map((w) => ({
      id: w.id, receiptNumber: w.receipt_number, date: formatMemberDateOnly(w.granted_date),
      category: w.category, amountMinor: w.amount_minor, currency: w.currency,
      reason: w.reason, status: w.status,
    })),
    attendances: (Array.isArray(attendanceRows) ? attendanceRows : []).map((a) => ({
      id: a.id, attendanceDate: formatMemberDateOnly(a.attendance_date), status: a.status,
      inTime: a.in_time ?? null, outTime: a.out_time ?? null, checkInMethod: a.check_in_method ?? 'MANUAL',
      isOverstay: Boolean(a.is_overstay), overstayMinutes: Number(a.overstay_minutes ?? 0),
      excused: Boolean(a.excused), leaveReason: a.leave_reason ?? null,
      shiftName: a.shift_name ?? null, seatNumber: a.seat_number ?? null,
    })),
    incidents: incidents.map((inc) => ({
      id: inc.id, occurredAt: inc.occurred_at, item: 'Membership Conduct / Compliance',
      reason: inc.reason, status: inc.status,
    })),
    activities: auditRows.map((a) => {
      const ov = a.old_value && typeof a.old_value === 'object' ? a.old_value : {};
      const nv = a.new_value && typeof a.new_value === 'object' ? a.new_value : {};
      const diffs: string[] = [];
      for (const k of ['expiryDate', 'status', 'dueFeeMinor', 'feeDeltaMinor'] as const) {
        if (nv[k] !== undefined && String(nv[k]) !== String(ov[k] ?? '')) {
          diffs.push(`${k}: ${ov[k] !== undefined ? `${String(ov[k])} → ` : ''}${String(nv[k])}`);
        }
      }
      const base = a.detail ?? `${a.operation} (${a.outcome})`;
      return {
        id: a.id, occurredAt: a.occurred_at,
        category: a.operation.toLowerCase().includes('pay') || Boolean(nv.feeDeltaMinor && String(nv.feeDeltaMinor) !== '0') ? ('billing' as const) : ('admin' as const),
        title: a.operation,
        description: diffs.length > 0 && !base.includes(':') ? `${base} [${diffs.join(' | ')}]` : base,
      };
    }),
  };
}

export async function insertMemberWaiverAndLedger(
  manager: EntityManager,
  input: MemberWaiverInput,
  member: { id: string; branchId: string; currency: string; dueFeeMinor?: string | number | bigint },
): Promise<AdminMemberWaiverDomain | null> {
  const lockedRows = (await manager.query(
    `SELECT due_fee_minor::text AS due_fee_minor
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      FOR UPDATE`,
    [input.libraryId, member.id],
  )) as Array<{ due_fee_minor: string }>;
  const currentDue = BigInt(lockedRows[0]?.due_fee_minor ?? member.dueFeeMinor ?? '0');
  const requestedWaiver = BigInt(input.amountMinor);
  if (requestedWaiver <= 0n) return null;
  if (requestedWaiver > currentDue) throw new AdminMembersDirectoryValidationException('Waiver amount cannot exceed current member due balance');
  const waiverId = randomUUID();
  const receiptNumber = `WAV-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_member_waivers
         (id, library_id, branch_id, member_id, receipt_number, category, amount_minor, currency, reason, status)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7::bigint, $8, $9, 'APPROVED')
       RETURNING id::text AS id, receipt_number, granted_at::date::text AS granted_date,
                 category, amount_minor::text AS amount_minor, currency, reason, status`,
      [waiverId, input.libraryId, member.branchId, member.id, receiptNumber, input.category, String(input.amountMinor), member.currency, input.reason],
    ),
  ) as Array<{ id: string; receipt_number: string; granted_date: Date | string; category: string; amount_minor: string; currency: string; reason: string; status: string }>;

  const inserted = rows[0];
  if (!inserted) return null;

  await manager.query(
    `UPDATE public.admin_members
        SET due_fee_minor = GREATEST(0, due_fee_minor - $3::bigint),
            fee_status = (CASE WHEN GREATEST(0, due_fee_minor - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum,
            revision = revision + 1, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [input.libraryId, member.id, String(input.amountMinor)],
  );
  await syncSubscriptionOnWaiverGrant(manager, input.libraryId, member.branchId, member.id, String(input.amountMinor));

  await manager.query(
    `INSERT INTO public.ledger_entries
       (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ($1::uuid, $2::uuid, $7::uuid, 'FEE_WAIVER', $8::uuid, $9::date, $3::uuid, 'FEE_WAIVER_CONCESSION', 'DEBIT', $4::bigint, $5),
            ($6::uuid, $2::uuid, $7::uuid, 'FEE_WAIVER', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
    [randomUUID(), input.libraryId, randomUUID(), String(input.amountMinor), member.currency, randomUUID(), member.branchId, inserted.id, formatMemberDateOnly(inserted.granted_date)],
  );

  return {
    id: inserted.id, receiptNumber: inserted.receipt_number, date: formatMemberDateOnly(inserted.granted_date),
    category: inserted.category, amountMinor: inserted.amount_minor, currency: inserted.currency,
    reason: inserted.reason, status: inserted.status,
  };
}
