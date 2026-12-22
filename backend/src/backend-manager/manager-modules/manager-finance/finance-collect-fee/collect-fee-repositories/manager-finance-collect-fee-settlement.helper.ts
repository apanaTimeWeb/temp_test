// RESPONSIBILITY: Module-local transactional helpers to settle FIFO open fines and linked payment promises during fee collection.
// FLOW: ManagerFinanceCollectFeeRepository -> settleOpenFinesFifoTx / fulfillLinkedPromiseAndTrustTx -> PostgreSQL

import type { EntityManager } from 'typeorm';

/**
 * Settles open manager_fines FIFO up to lateFeeMinor so collecting late fees closes pending penalties.
 */
export async function settleOpenFinesFifoTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  paymentId: string,
  lateFeeBig: bigint,
): Promise<void> {
  if (lateFeeBig <= 0n) return;
  const openFines = (await manager.query(
    `SELECT id::text AS id,
            COALESCE(amount_minor, 0)::bigint::text AS amount_minor_text,
            COALESCE(waived_minor, 0)::bigint::text AS waived_minor_text
       FROM public.manager_fines
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND deleted_at IS NULL
      ORDER BY due_date ASC, created_at ASC, id ASC
      FOR UPDATE`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string; amount_minor_text: string; waived_minor_text: string }>;

  let remaining = lateFeeBig;
  for (const fine of openFines) {
    if (remaining <= 0n) break;
    const netDue = BigInt(fine.amount_minor_text) - BigInt(fine.waived_minor_text);
    if (netDue <= 0n) continue;
    if (remaining >= netDue) {
      await manager.query(
        `UPDATE public.manager_fines
            SET status = 'PAID'::public.manager_fines_status_enum,
                payment_id = $3::uuid,
                paid_at = NOW(),
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, fine.id, paymentId],
      );
      remaining -= netDue;
    }
  }
}

/**
 * Marks a linked payment promise FULFILLED and recomputes public.manager_member_trust_scores atomically.
 */
export async function fulfillLinkedPromiseAndTrustTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  promiseId: string,
  businessDate: string,
): Promise<void> {
  const updated = (await manager.query(
    `UPDATE public.manager_payment_promises
        SET status = 'FULFILLED'::public.manager_payment_promises_status_enum,
            fulfilled_date = $5::date,
            updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND id = $4::uuid AND status::text <> 'FULFILLED' AND deleted_at IS NULL
      RETURNING id::text AS id`,
    [libraryId, branchId, memberId, promiseId, businessDate],
  )) as Array<{ id: string }>;
  if (!updated[0]) return;

  const statsRows = (await manager.query(
    `SELECT COUNT(*)::int AS total,
            COALESCE(SUM(times_changed), 0)::int AS changed,
            COUNT(*) FILTER (WHERE status::text = 'FULFILLED')::int AS fulfilled
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, branchId, memberId],
  )) as Array<{ total: number; changed: number; fulfilled: number }>;
  const total = Number(statsRows[0]?.total ?? 0);
  const changed = Number(statsRows[0]?.changed ?? 0);
  const fulfilled = Number(statsRows[0]?.fulfilled ?? 0);
  const ratio = total > 0 ? fulfilled / total : 1;
  const score = Math.max(0, Math.min(100, Math.round(ratio * 100 - Math.min(40, changed * 8))));
  const badge = score >= 75 ? 'RELIABLE' : score >= 45 ? 'MODERATE' : 'LOW';

  await manager.query(
    `INSERT INTO public.manager_member_trust_scores (
       id, library_id, branch_id, member_id, trust_score, total_promises, times_changed, fulfilled_count, badge
     ) VALUES (
       gen_random_uuid(), $1::uuid, $2::uuid, $3::uuid, $4::int, $5::int, $6::int, $7::int,
       $8::public.manager_member_trust_scores_badge_enum
     )
     ON CONFLICT (library_id, member_id) DO UPDATE SET
       trust_score = EXCLUDED.trust_score,
       total_promises = EXCLUDED.total_promises,
       times_changed = EXCLUDED.times_changed,
       fulfilled_count = EXCLUDED.fulfilled_count,
       badge = EXCLUDED.badge,
       updated_at = NOW()`,
    [libraryId, branchId, memberId, score, total, changed, fulfilled, badge],
  );
}
