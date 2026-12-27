// RESPONSIBILITY: Advisory-locked daily sweep transitioning overdue PENDING payment promises to BROKEN (S17).
// FLOW: CoreBackgroundSchedulerService.runTick() -> runOverduePromiseBrokenSweep() -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { computeMemberTrustScore } from '@/core/utils/trust-score.utils.js';
import type { DataSource } from 'typeorm';

export async function runOverduePromiseBrokenSweep(dataSource: DataSource): Promise<number> {
  return dataSource.transaction(async (manager) => {
    const updated = (await manager.query(
      `WITH overdue AS (
         UPDATE public.manager_payment_promises pp
            SET status = 'BROKEN'::public.manager_payment_promises_status_enum,
                revision = pp.revision + 1,
                updated_at = CURRENT_TIMESTAMP
           FROM public.libraries l
          WHERE l.id = pp.library_id
            AND l.deleted_at IS NULL
            AND pp.deleted_at IS NULL
            AND pp.status::text = 'PENDING'
            AND pp.expected_date IS NOT NULL
            AND pp.expected_date < (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date
          RETURNING pp.id::text AS id, pp.library_id::text AS library_id,
                    pp.branch_id::text AS branch_id, pp.member_id::text AS member_id,
                    pp.expected_date::text AS expected_date
       )
       SELECT id, library_id, branch_id, member_id, expected_date FROM overdue`,
    )) as Array<{ id: string; library_id: string; branch_id: string; member_id: string; expected_date: string }>;

    const affectedMembers = new Map<string, { libraryId: string; branchId: string; memberId: string }>();
    for (const row of updated) {
      affectedMembers.set(`${row.library_id}:${row.branch_id}:${row.member_id}`, {
        libraryId: row.library_id, branchId: row.branch_id, memberId: row.member_id,
      });
      const payload = {
        libraryId: row.library_id, branchId: row.branch_id, memberId: row.member_id,
        promiseId: row.id, expectedDate: row.expected_date, status: 'BROKEN', source: 'SCHEDULER',
      };
      await manager.query(
        `INSERT INTO public.audit_logs (id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, library_id, new_value, detail)
         VALUES ($1::uuid, 'SYSTEM_SCHEDULER', 'FINANCE_PROMISE_BROKEN', NOW(), 'SUCCESS', 'manager_payment_promises', $2::text, $3::uuid, $4::jsonb, $5)`,
        [randomUUID(), row.id, row.library_id, JSON.stringify(payload), `Marked payment promise BROKEN after due date ${row.expected_date}`],
      );
    }

    for (const member of affectedMembers.values()) {
      const statsRows = (await manager.query(
        `SELECT COUNT(*)::int AS total,
                COALESCE(SUM(times_changed), 0)::int AS changed,
                COUNT(*) FILTER (WHERE status::text = 'FULFILLED')::int AS fulfilled,
                COUNT(*) FILTER (WHERE status::text = 'BROKEN')::int AS broken
           FROM public.manager_payment_promises
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
        [member.libraryId, member.branchId, member.memberId],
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
        [member.libraryId, member.branchId, member.memberId, score, total, changed, fulfilled, badge],
      );
    }

    return updated.length;
  });
}
