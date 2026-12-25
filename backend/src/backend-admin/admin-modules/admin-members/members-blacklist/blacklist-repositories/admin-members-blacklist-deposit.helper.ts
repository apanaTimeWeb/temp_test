// RESPONSIBILITY: Forfeits active HELD security deposits and posts balanced double-entry ledger rows on blacklist confiscation (S06 #2).
// FLOW: insertBlacklistAndBlockMember -> forfeitHeldDepositsForMember -> PostgreSQL (admin_security_deposits + ledger_entries)

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';

interface ForfeitedDepositRow {
  readonly id: string;
  readonly branch_id: string;
  readonly deposit_amount_minor: string;
  readonly currency: string;
  readonly entry_date: string;
}

export async function forfeitHeldDepositsForMember(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId: string | null,
): Promise<number> {
  const forfeited = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_security_deposits
          SET status = 'FORFEITED'::public.admin_security_deposits_status_enum,
              deduction_amount_minor = deposit_amount_minor,
              deduction_reason = COALESCE(NULLIF(BTRIM(deduction_reason), ''), 'Confiscated via blacklist entry'),
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND member_id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text = 'HELD' AND deleted_at IS NULL
        RETURNING id::text AS id, branch_id::text AS branch_id,
                  deposit_amount_minor::text AS deposit_amount_minor, currency,
                  COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE::text) AS entry_date`,
      [libraryId, memberId, branchId],
    ),
  ) as ForfeitedDepositRow[];

  for (const row of forfeited) {
    const amount = BigInt(row.deposit_amount_minor || '0');
    if (amount <= 0n) continue;
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $7::bigint, $8),
         ($9::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $7::bigint, $8)`,
      [randomUUID(), libraryId, row.branch_id, row.id, row.entry_date, journalId, amount.toString(), row.currency, randomUUID()],
    );
  }
  return forfeited.length;
}
