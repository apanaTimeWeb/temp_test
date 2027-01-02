// RESPONSIBILITY: Canonical deposit settlement helper for alumni archival (DB sum, admin_refunds, mode-matched ledger).
// FLOW: ManagerMembersAlumniRepository.archiveMemberAsAlumni -> manager-members-alumni-settle.helper.ts

import { randomUUID } from 'node:crypto';

import { ConflictException } from '@nestjs/common';

import {
  MANAGER_MEMBERS_ALUMNI_EVENTS,
  type ManagerAlumniDepositStatusValue,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';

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

export interface SettledAlumniDepositResult {
  readonly totalDepositMinor: bigint;
  readonly outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }>;
}

/** Authoritatively sums HELD deposits, inserts canonical admin_refunds rows, and credits original payment mode account. */
export async function settleDepositsOnAlumniArchival(
  manager: EntityManager,
  p: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly memberId: string;
    readonly leftDate: string;
    readonly currency: string;
    readonly actorId: string | null;
    readonly depositStatus: ManagerAlumniDepositStatusValue;
  },
): Promise<SettledAlumniDepositResult> {
  const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [];

  if (String(p.depositStatus).toUpperCase() === 'FORFEITED' || p.depositStatus === 'REFUNDED' || p.depositStatus === 'SETTLED') {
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
  }

  if (String(p.depositStatus).toUpperCase() === 'FORFEITED') {
    const rawForfeited: unknown = await manager.query(
      `UPDATE public.admin_security_deposits
          SET status = 'FORFEITED'::public.admin_security_deposits_status_enum,
              deduction_amount_minor = deposit_amount_minor,
              deduction_reason = COALESCE(deduction_reason, 'Forfeited upon alumni archival'),
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
        RETURNING id, COALESCE(deposit_amount_minor, 0)::bigint::text AS dep_text,
                  COALESCE(deduction_amount_minor, 0)::bigint::text AS prev_ded_text, currency`,
      [p.libraryId, p.branchId, p.memberId],
    );
    const forfeitedDeps = (
      Array.isArray(rawForfeited) && Array.isArray(rawForfeited[0])
        ? rawForfeited[0]
        : Array.isArray(rawForfeited)
          ? rawForfeited
          : []
    ) as Array<{ id?: string; dep_text?: string; prev_ded_text?: string; currency?: string }>;
    let totalForfeitedMinor = 0n;
    for (const dep of forfeitedDeps) {
      if (!dep?.id) continue;
      const depBig = BigInt(dep.dep_text ?? '0');
      const cur = dep.currency || p.currency || 'INR';
      totalForfeitedMinor += depBig;
      const postedRows = (await manager.query(
        `SELECT COALESCE(SUM(CASE WHEN account_id IN ('DEPOSIT_FORFEIT_INCOME','LOST_KEY_INCOME') AND direction = 'CREDIT' THEN amount_minor_units ELSE 0 END), 0)::text AS pf,
                COALESCE(SUM(CASE WHEN account_id = 'SECURITY_DEPOSIT_LIABILITY' AND direction = 'DEBIT' THEN amount_minor_units ELSE 0 END), 0)::text AS pl
           FROM public.ledger_entries WHERE library_id = $1::uuid AND source_type = 'SECURITY_DEPOSIT' AND source_id = $2::uuid`,
        [p.libraryId, dep.id],
      )) as Array<{ pf: string; pl: string }>;
      const delta = depBig > BigInt(postedRows[0]?.pl ?? '0') ? depBig - BigInt(postedRows[0]?.pl ?? '0') : 0n;
      const forfeitDelta = depBig > BigInt(postedRows[0]?.pf ?? '0') ? depBig - BigInt(postedRows[0]?.pf ?? '0') : 0n;
      const postAmt = delta < forfeitDelta ? delta : forfeitDelta;
      if (postAmt > 0n) {
        const jId = randomUUID();
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5),
                  ($9::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
          [randomUUID(), p.libraryId, jId, postAmt.toString(), cur, p.branchId, dep.id, p.leftDate, randomUUID()],
        );
      }
      outboxEvents.push({
        eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.DEPOSIT_SETTLED,
        aggregateId: dep.id,
        payload: { memberId: p.memberId, branchId: p.branchId, outcome: 'FORFEITED' },
      });
    }
    return { totalDepositMinor: totalForfeitedMinor, outboxEvents };
  }

  if (p.depositStatus !== 'REFUNDED' && p.depositStatus !== 'SETTLED') {
    const heldRows = (await manager.query(
      `SELECT COALESCE(SUM(GREATEST(deposit_amount_minor - deduction_amount_minor, 0)), 0)::bigint::text AS total_minor
         FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL`,
      [p.libraryId, p.branchId, p.memberId],
    )) as Array<{ total_minor?: string }>;
    return { totalDepositMinor: BigInt(heldRows[0]?.total_minor ?? '0'), outboxEvents };
  }

  const rawSettled: unknown = await manager.query(
    `UPDATE public.admin_security_deposits
        SET status = 'REFUNDED'::public.admin_security_deposits_status_enum, refunded_date = $3::date,
            deduction_reason = COALESCE(deduction_reason, $5), revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid
        AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
      RETURNING id, COALESCE(deposit_amount_minor, 0)::bigint::text AS dep_text,
                COALESCE(deduction_amount_minor, 0)::bigint::text AS ded_text, currency`,
    [
      p.libraryId,
      p.branchId,
      p.leftDate,
      p.memberId,
      p.depositStatus === 'SETTLED' ? 'Settled upon alumni archival' : 'Refunded upon alumni archival',
    ],
  );
  const settledDeps = (
    Array.isArray(rawSettled) && Array.isArray(rawSettled[0])
      ? rawSettled[0]
      : Array.isArray(rawSettled)
        ? rawSettled
        : []
  ) as Array<{ id?: string; dep_text?: string; ded_text?: string; currency?: string }>;

  let totalDepositMinor = 0n;
  const actorDisplayName = settledDeps.length > 0
    ? await resolveActorDisplayName(manager, p.libraryId, p.actorId)
    : 'SYSTEM';
  for (const dep of settledDeps) {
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
        `UPDATE public.admin_security_deposits
            SET status = 'FORFEITED'::public.admin_security_deposits_status_enum, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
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
           $7::bigint, $8::bigint, $9::bigint, $10, $11, $12, $6::date, 'PROCESSED', $13)`,
        [
          randomUUID(), p.libraryId, p.branchId, p.memberId, dep.id, p.leftDate,
          depBig.toString(), dedBig.toString(), netRef.toString(), cur,
          p.depositStatus === 'SETTLED' ? 'Security deposit settled on alumni archival' : 'Security deposit refunded on alumni archival',
          paymentMethod, actorDisplayName,
        ],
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
    outboxEvents.push({
      eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.DEPOSIT_SETTLED,
      aggregateId: dep.id,
      payload: { memberId: p.memberId, branchId: p.branchId, paymentMethod, outcome: p.depositStatus },
    });
  }

  return { totalDepositMinor, outboxEvents };
}
