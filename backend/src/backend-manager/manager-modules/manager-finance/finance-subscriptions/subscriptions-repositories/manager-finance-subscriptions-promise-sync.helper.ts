// RESPONSIBILITY: Module-local FIFO payment promise fulfillment and trust-score sync inside subscription renewal transactions.
// FLOW: ManagerFinanceSubscriptionsRepository -> manager-finance-subscriptions-promise-sync.helper.ts -> PostgreSQL

import { computeMemberTrustScore } from '@/core/utils/trust-score.utils.js';

import type { EntityManager } from 'typeorm';

/**
 * Fulfills open PENDING/OVERDUE payment promises FIFO when subscription renewal reduces/clears prior member dues.
 * Valid statuses per CHK_mgr_ptp_status: 'PENDING' | 'OVERDUE' | 'FULFILLED' | 'BROKEN'.
 */
export async function syncSubscriptionPromisesAndTrustTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  paymentDate: string,
  dueReductionMinor: bigint,
  newDueMinor: bigint,
): Promise<void> {
  if (newDueMinor !== 0n && dueReductionMinor <= 0n) return;

  const openPromises = (await manager.query(
    `SELECT id::text AS id, COALESCE(promised_amount_minor, 0)::bigint::text AS promised_amount_minor
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status::text IN ('PENDING', 'OVERDUE') AND deleted_at IS NULL
      ORDER BY expected_date ASC, created_at ASC, id ASC
      FOR UPDATE`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string; promised_amount_minor?: string }>;

  let remainingCreditBig = dueReductionMinor;
  let fulfilledAny = false;
  for (const ptp of openPromises) {
    const ptpAmtBig = BigInt(ptp.promised_amount_minor || '0');
    const shouldFulfill =
      newDueMinor === 0n
      || (ptpAmtBig > 0n && remainingCreditBig >= ptpAmtBig)
      || (ptpAmtBig === 0n && remainingCreditBig > 0n);
    if (!shouldFulfill) break;
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET status = 'FULFILLED'::public.manager_payment_promises_status_enum,
              fulfilled_date = $4::date, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, ptp.id, paymentDate],
    );
    fulfilledAny = true;
    remainingCreditBig = remainingCreditBig > ptpAmtBig ? remainingCreditBig - ptpAmtBig : 0n;
  }

  if (!fulfilledAny) return;
  const statsRows = (await manager.query(
    `SELECT COUNT(*)::int AS total,
            COALESCE(SUM(times_changed), 0)::int AS changed,
            COUNT(*) FILTER (WHERE status::text = 'FULFILLED')::int AS fulfilled,
            COUNT(*) FILTER (WHERE status::text = 'BROKEN')::int AS broken
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, branchId, memberId],
  )) as Array<{ total: number; changed: number; fulfilled: number; broken?: number }>;
  const total = Number(statsRows[0]?.total ?? 0);
  const changed = Number(statsRows[0]?.changed ?? 0);
  const fulfilled = Number(statsRows[0]?.fulfilled ?? 0);
  const broken = Number(statsRows[0]?.broken ?? 0);
  const { score, badge } = computeMemberTrustScore(changed, broken, fulfilled);

  await manager.query(
    `INSERT INTO public.manager_member_trust_scores (
       id, library_id, branch_id, member_id, trust_score, total_promises, times_changed, fulfilled_count, badge
     ) VALUES (
       gen_random_uuid(), $1::uuid, $2::uuid, $3::uuid, $4::int, $5::int, $6::int, $7::int,
       $8::public.manager_member_trust_scores_badge_enum
     )
     ON CONFLICT (library_id, member_id) DO UPDATE SET
       branch_id = EXCLUDED.branch_id,
       trust_score = EXCLUDED.trust_score,
       total_promises = EXCLUDED.total_promises,
       times_changed = EXCLUDED.times_changed,
       fulfilled_count = EXCLUDED.fulfilled_count,
       badge = EXCLUDED.badge,
       updated_at = NOW()`,
    [libraryId, branchId, memberId, score, total, changed, fulfilled, badge],
  );
}
