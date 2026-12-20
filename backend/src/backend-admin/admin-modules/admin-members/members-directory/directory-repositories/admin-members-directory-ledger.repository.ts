// RESPONSIBILITY: Member ledger reads (zero swallowed errors) and transactional fee waiver grants.
// FLOW: AdminMembersDirectoryRepository -> ledger.repository.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { formatMemberDateOnly } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { queryMemberById } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-read.repository.js';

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

  const [payments, incidents, auditRows, waivers] = await Promise.all([
    manager.query(
      `SELECT id::text AS id, receipt_number, payment_date,
              amount_minor::text AS amount_minor, late_fee_minor::text AS late_fee_minor,
              currency, mode::text AS mode, txn_id, status::text AS status, remark
         FROM public.admin_payments
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
        ORDER BY payment_date DESC, created_at DESC, id DESC LIMIT 50`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; receipt_number: string; payment_date: Date | string; amount_minor: string; late_fee_minor: string; currency: string; mode: string; txn_id: string | null; status: string; remark: string | null }>>,
    manager.query(
      `SELECT id::text AS id, COALESCE(created_at, now())::text AS occurred_at,
              COALESCE(reason, 'Blacklist / Discipline Flag') AS reason, status::text AS status
         FROM public.admin_blacklist_entries
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
        ORDER BY created_at DESC, id DESC LIMIT 25`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; occurred_at: string; reason: string; status: string }>>,
    manager.query(
      `SELECT id::text AS id, operation, outcome, detail, occurred_at::text AS occurred_at
         FROM public.audit_logs
        WHERE library_id = $1::uuid AND resource_id = $2::text
        ORDER BY occurred_at DESC, id DESC LIMIT 30`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; operation: string; outcome: string; detail: string | null; occurred_at: string }>>,
    manager.query(
      `SELECT id::text AS id, receipt_number, granted_at::date AS granted_date,
              category, amount_minor::text AS amount_minor, currency, reason, status
         FROM public.admin_member_waivers
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL
        ORDER BY granted_at DESC, id DESC LIMIT 50`,
      [libraryId, memberId],
    ) as Promise<Array<{ id: string; receipt_number: string; granted_date: Date | string; category: string; amount_minor: string; currency: string; reason: string; status: string }>>,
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
    })),
    waivers: waivers.map((w) => ({
      id: w.id, receiptNumber: w.receipt_number, date: formatMemberDateOnly(w.granted_date),
      category: w.category, amountMinor: w.amount_minor, currency: w.currency,
      reason: w.reason, status: w.status,
    })),
    incidents: incidents.map((inc) => ({
      id: inc.id, occurredAt: inc.occurred_at, item: 'Membership Conduct / Compliance',
      reason: inc.reason, status: inc.status,
    })),
    activities: auditRows.map((a) => ({
      id: a.id, occurredAt: a.occurred_at,
      category: a.operation.toLowerCase().includes('pay') ? ('billing' as const) : ('admin' as const),
      title: a.operation, description: a.detail ?? `${a.operation} (${a.outcome})`,
    })),
  };
}

export async function insertMemberWaiverAndLedger(
  manager: EntityManager,
  input: MemberWaiverInput,
  member: { id: string; branchId: string; currency: string },
): Promise<AdminMemberWaiverDomain | null> {
  const waiverId = randomUUID();
  const receiptNumber = `WAV-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_member_waivers
         (id, library_id, branch_id, member_id, receipt_number, category, amount_minor, currency, reason, status)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7::bigint, $8, $9, 'APPROVED')
       RETURNING id::text AS id, receipt_number, granted_at::date AS granted_date,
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

  await manager.query(
    `INSERT INTO public.ledger_entries (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ($1::uuid, $2::uuid, $3::uuid, 'FEE_WAIVER_CONCESSION', 'DEBIT', $4::bigint, $5),
            ($6::uuid, $2::uuid, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
    [randomUUID(), input.libraryId, randomUUID(), String(input.amountMinor), member.currency, randomUUID()],
  );

  return {
    id: inserted.id, receiptNumber: inserted.receipt_number, date: formatMemberDateOnly(inserted.granted_date),
    category: inserted.category, amountMinor: inserted.amount_minor, currency: inserted.currency,
    reason: inserted.reason, status: inserted.status,
  };
}
