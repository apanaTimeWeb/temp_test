// RESPONSIBILITY: Atomic deposit refund/settlement & canonical admin_refunds + mode-matched ledger helper for graduation.
// FLOW: ManagerMembersDirectoryRepository.graduateMember -> manager-members-directory-graduate.helper.ts

import { randomUUID } from 'node:crypto';

import { ConflictException } from '@nestjs/common';

import { MANAGER_MEMBERS_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';

import type { EntityManager } from 'typeorm';

const MODE_BY_LEDGER_ACCOUNT: Record<string, string> = {
  UPI_CLEARING: 'UPI',
  CARD_SETTLEMENT: 'CARD',
  BANK_SETTLEMENT: 'BANK',
  CASH_RECEIPTS: 'CASH',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveActorDisplayName(
  manager: EntityManager,
  libraryId: string,
  actorId: string | null | undefined,
): Promise<string> {
  const trimmed = actorId?.trim();
  if (!trimmed) return 'SYSTEM';
  if (!UUID_RE.test(trimmed)) return trimmed.slice(0, 120);
  const rows = (await manager.query(
    `SELECT COALESCE(
       (SELECT NULLIF(BTRIM(s.name), '')
          FROM public.admin_staff s
         WHERE s.library_id = $2::uuid AND s.master_user_id = $1::uuid AND s.deleted_at IS NULL
         LIMIT 1),
       (SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.email), ''))
          FROM public.users u
         WHERE u.id = $1::uuid AND u.deleted_at IS NULL
         LIMIT 1),
       'SYSTEM'
     ) AS display_name`,
    [trimmed, libraryId],
  )) as Array<{ display_name?: string | null }>;
  const resolved = rows[0]?.display_name?.trim();
  return resolved && !UUID_RE.test(resolved) ? resolved.slice(0, 120) : 'SYSTEM';
}

export interface SettledDepositSummary {
  readonly totalDepositMinor: bigint;
  readonly outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }>;
}

/** Sums authoritative HELD deposits, updates status, creates canonical admin_refunds rows, and credits original mode account. */
export async function settleHeldDepositsOnGraduation(
  manager: EntityManager,
  p: {
    readonly libraryId: string; readonly branchId: string; readonly memberId: string;
    readonly leftDate: string; readonly currency: string; readonly actorId: string | null;
    readonly depositStatus: 'HELD' | 'SETTLED' | 'REFUNDED' | 'NONE';
  },
): Promise<SettledDepositSummary> {
  const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [];
  if (p.depositStatus !== 'REFUNDED' && p.depositStatus !== 'SETTLED') {
    const heldRows = (await manager.query(
      `SELECT COALESCE(SUM(deposit_amount_minor - deduction_amount_minor), 0)::bigint::text AS total_minor
         FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND currency = $4 AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL`,
      [p.libraryId, p.branchId, p.memberId, p.currency || 'INR'],
    )) as Array<{ total_minor?: string }>;
    return { totalDepositMinor: BigInt(heldRows[0]?.total_minor ?? '0'), outboxEvents };
  }

  const openRef = (await manager.query(
    `SELECT id FROM public.admin_refunds
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND security_deposit_id IS NOT NULL
        AND status::text IN ('PENDING', 'REQUESTED', 'APPROVED') AND deleted_at IS NULL LIMIT 1`,
    [p.libraryId, p.branchId, p.memberId],
  )) as Array<{ id: string }>;
  if (openRef.length > 0) {
    throw new ConflictException('Cannot settle deposits while an open refund request exists for this member.');
  }
  const lockedDay = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [p.libraryId, p.branchId, p.leftDate.slice(0, 10)],
  )) as Array<{ id: string }>;
  if (lockedDay.length > 0) {
    throw new ConflictException('Daily settlement for this date is APPROVED and locked; deposits cannot be settled.');
  }

  const rawDeps: unknown = await manager.query(
    `UPDATE public.admin_security_deposits
        SET status = 'REFUNDED'::public.admin_security_deposits_status_enum, refunded_date = $3::date,
            deduction_reason = COALESCE(deduction_reason, 'Settled upon member graduation'),
            revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid
        AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
      RETURNING id, COALESCE(deposit_amount_minor, 0)::bigint::text AS dep_text,
                COALESCE(deduction_amount_minor, 0)::bigint::text AS ded_text, currency`,
    [p.libraryId, p.branchId, p.leftDate, p.memberId],
  );
  const deps = (Array.isArray(rawDeps) && Array.isArray(rawDeps[0]) ? rawDeps[0] : Array.isArray(rawDeps) ? rawDeps : []) as Array<{ id?: string; dep_text?: string; ded_text?: string; currency?: string }>;
  let totalDepositMinor = 0n;
  const actorDisplayName = deps.length > 0
    ? await resolveActorDisplayName(manager, p.libraryId, p.actorId)
    : 'SYSTEM';

  for (const dep of deps) {
    if (!dep?.id) continue;
    const depBig = BigInt(dep.dep_text ?? '0');
    const rawDed = BigInt(dep.ded_text ?? '0');
    const dedBig = rawDed > depBig ? depBig : rawDed > 0n ? rawDed : 0n;
    const netRef = depBig - dedBig;
    const nextDepStatus = netRef === 0n && dedBig > 0n ? 'FORFEITED' : 'REFUNDED';
    const cur = dep.currency || p.currency || 'INR';
    totalDepositMinor += depBig;

    if (nextDepStatus === 'FORFEITED') {
      await manager.query(
        `UPDATE public.admin_security_deposits SET status = 'FORFEITED'::public.admin_security_deposits_status_enum, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [p.libraryId, p.branchId, dep.id],
      );
    }

    const origLedger = (await manager.query(
      `SELECT account_id FROM public.ledger_entries
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND source_type = 'SECURITY_DEPOSIT' AND source_id = $3::uuid AND direction = 'DEBIT'
        ORDER BY created_at ASC, id ASC LIMIT 1`,
      [p.libraryId, p.branchId, dep.id],
    )) as Array<{ account_id?: string }>;
    const creditAccount = origLedger[0]?.account_id && MODE_BY_LEDGER_ACCOUNT[origLedger[0].account_id]
      ? origLedger[0].account_id
      : 'CASH_RECEIPTS';
    const paymentMethod = MODE_BY_LEDGER_ACCOUNT[creditAccount] ?? 'CASH';

    if (netRef > 0n) {
      await manager.query(
        `INSERT INTO public.admin_refunds (
           id, library_id, branch_id, member_id, security_deposit_id, exit_date,
           deposit_held_minor, deduction_amount_minor, refund_amount_minor, currency,
           reason, payment_method, processed_date, status, processed_by
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::date,
           $7::bigint, $8::bigint, $9::bigint, $10, 'Security deposit settled on graduation', $11, $6::date, 'PROCESSED', $12)`,
        [randomUUID(), p.libraryId, p.branchId, p.memberId, dep.id, p.leftDate, depBig.toString(), dedBig.toString(), netRef.toString(), cur, paymentMethod, actorDisplayName],
      );
    }
    if (depBig > 0n) {
      const postedRows = (await manager.query(
        `SELECT COALESCE(SUM(CASE WHEN account_id IN ('DEPOSIT_FORFEIT_INCOME','LOST_KEY_INCOME') AND direction = 'CREDIT' THEN amount_minor_units ELSE 0 END), 0)::text AS pf,
                COALESCE(SUM(CASE WHEN account_id = 'SECURITY_DEPOSIT_LIABILITY' AND direction = 'DEBIT' THEN amount_minor_units ELSE 0 END), 0)::text AS pl
           FROM public.ledger_entries WHERE library_id = $1::uuid AND source_type = 'SECURITY_DEPOSIT' AND source_id = $2::uuid`,
        [p.libraryId, dep.id],
      )) as Array<{ pf: string; pl: string }>;
      const forfeitDelta = dedBig > BigInt(postedRows[0]?.pf ?? '0') ? dedBig - BigInt(postedRows[0]?.pf ?? '0') : 0n;
      const liabRem = depBig > BigInt(postedRows[0]?.pl ?? '0') ? depBig - BigInt(postedRows[0]?.pl ?? '0') : 0n;
      const liabDebit = netRef + forfeitDelta <= liabRem ? netRef + forfeitDelta : liabRem;
      if (liabDebit > 0n && liabDebit === netRef + forfeitDelta) {
        const jId = randomUUID();
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`,
          [randomUUID(), p.libraryId, jId, liabDebit.toString(), cur, p.branchId, dep.id, p.leftDate],
        );
        if (netRef > 0n) {
          await manager.query(
            `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
             VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, $9, 'CREDIT', $4::bigint, $5)`,
            [randomUUID(), p.libraryId, jId, netRef.toString(), cur, p.branchId, dep.id, p.leftDate, creditAccount],
          );
        }
        if (forfeitDelta > 0n) {
          await manager.query(
            `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
             VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
            [randomUUID(), p.libraryId, jId, forfeitDelta.toString(), cur, p.branchId, dep.id, p.leftDate],
          );
        }
      }
    }
    outboxEvents.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.DEPOSIT_SETTLED, aggregateId: dep.id, payload: { memberId: p.memberId, branchId: p.branchId, paymentMethod, outcome: p.depositStatus } });
  }
  return { totalDepositMinor, outboxEvents };
}
