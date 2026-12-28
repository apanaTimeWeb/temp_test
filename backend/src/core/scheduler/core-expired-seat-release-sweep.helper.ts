// RESPONSIBILITY: Advisory-locked daily sweep releasing seats of EXPIRED/SUSPENDED members past the 3-day grace window (S15).
// FLOW: CoreBackgroundSchedulerService.runTick() -> runExpiredSeatAutoReleaseSweep() -> PostgreSQL

import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';

const DEFAULT_GRACE_DAYS = 3;

export async function runExpiredSeatAutoReleaseSweep(
  dataSource: DataSource,
  graceDays = DEFAULT_GRACE_DAYS,
): Promise<number> {
  const safeGrace = Math.max(0, Math.min(90, Math.trunc(graceDays)));
  return dataSource.transaction(async (manager) => {
    const candidates = (await manager.query(
      `SELECT m.id::text AS id, m.library_id::text AS library_id, m.branch_id::text AS branch_id,
              m.seat_id::text AS seat_id,
              (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date::text AS business_date
         FROM public.admin_members m
         JOIN public.libraries l ON l.id = m.library_id AND l.deleted_at IS NULL
        WHERE m.deleted_at IS NULL
          AND m.seat_id IS NOT NULL
          AND m.expiry_date IS NOT NULL
          AND m.status::text IN ('EXPIRED', 'SUSPENDED')
          AND m.expiry_date < (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date - $1::int
          AND NOT EXISTS (
            SELECT 1 FROM public.manager_payment_promises pp
             WHERE pp.library_id = m.library_id AND pp.branch_id = m.branch_id AND pp.member_id = m.id
               AND pp.status::text = 'PENDING' AND pp.promised_amount_minor > 0
               AND pp.expected_date >= (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date
               AND pp.expected_date <= (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date + 30
               AND pp.deleted_at IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.manager_member_subscriptions sub
             WHERE sub.library_id = m.library_id AND sub.branch_id = m.branch_id AND sub.member_id = m.id
               AND sub.status::text = 'ACTIVE'
               AND sub.end_date >= (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date
               AND sub.end_date > COALESCE(m.expiry_date, (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date - 1)
               AND sub.deleted_at IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.manager_member_attendances ma
             WHERE ma.library_id = m.library_id AND ma.branch_id = m.branch_id AND ma.member_id = m.id
               AND ma.attendance_date = (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date
               AND ma.status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'LATE', 'OVERSTAY')
               AND ma.deleted_at IS NULL
          )
        ORDER BY m.id ASC
        LIMIT 500
        FOR UPDATE OF m`,
      [safeGrace],
    )) as Array<{ id: string; library_id: string; branch_id: string; seat_id: string; business_date: string }>;

    if (candidates.length === 0) return 0;

    for (const row of candidates) {
      await manager.query(
        `UPDATE public.admin_members
            SET seat_id = NULL, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [row.library_id, row.branch_id, row.id],
      );
      await manager.query(
        `UPDATE public.admin_seats s
            SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = $3::uuid AND s.deleted_at IS NULL
            AND s.status::text IN ('OCCUPIED', 'EXPIRING')
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_members om
               WHERE om.library_id = $1::uuid AND om.branch_id = $2::uuid
                 AND om.seat_id = s.id AND om.status::text = 'ACTIVE' AND om.deleted_at IS NULL
            )`,
        [row.library_id, row.branch_id, row.seat_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                occupied_till = CASE WHEN $4::date >= occupied_from THEN $4::date ELSE NULL END,
                duration_days = CASE WHEN $4::date >= occupied_from THEN GREATEST(0, ($4::date - occupied_from)) ELSE 0 END,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
        [row.library_id, row.branch_id, row.id, row.business_date],
      );
      await manager.query(
        `UPDATE public.manager_member_subscriptions
            SET status = 'EXPIRED'::public.manager_member_subscriptions_status_enum,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND status::text = 'ACTIVE' AND deleted_at IS NULL
            AND (end_date IS NULL OR end_date < $4::date)`,
        [row.library_id, row.branch_id, row.id, row.business_date],
      );
      const payload = {
        libraryId: row.library_id, branchId: row.branch_id, memberId: row.id,
        releasedSeatId: row.seat_id, reason: 'EXPIRED_GRACE_WINDOW_EXCEEDED', source: 'SCHEDULER',
      };
      await manager.query(
        `INSERT INTO public.audit_logs (id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, library_id, new_value, detail)
         VALUES ($1::uuid, 'SYSTEM_SCHEDULER', 'FINANCE_SEAT_RELEASED', NOW(), 'SUCCESS', 'admin_seats', $2::text, $3::uuid, $4::jsonb, $5)`,
        [randomUUID(), row.seat_id, row.library_id, JSON.stringify(payload), `Auto-released seat after ${safeGrace}-day expiry grace window`],
      );
      await manager.query(
        `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
         VALUES ($1::uuid, $2::uuid, 'ADMIN.SEATS_MATRIX.SEAT_VACATED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
        [randomUUID(), randomUUID(), row.seat_id, JSON.stringify(payload)],
      );
    }

    return candidates.length;
  });
}
