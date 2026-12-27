// RESPONSIBILITY: Advisory-locked daily member auto-suspend sweep driven by admin_auto_suspend_rules.
// FLOW: CoreBackgroundSchedulerService.runTick() -> runMemberAutoSuspendSweep() -> PostgreSQL

import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';

export async function runMemberAutoSuspendSweep(dataSource: DataSource): Promise<number> {
  const rules = (await dataSource.query(
    `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
            overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend
       FROM public.admin_auto_suspend_rules
      WHERE deleted_at IS NULL AND COALESCE(enabled, false) = true`,
  )) as Array<{ id: string; library_id: string; branch_id: string; overdue_grace_days: number; max_consecutive_absent_days: number; release_seat_on_suspend: boolean }>;

  let totalSuspended = 0;
  for (const rule of rules) {
    const count = await dataSource.transaction(async (manager) => {
      const updated = (await manager.query(
        `WITH tenant_tz AS (
           SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata') AS tz
         ),
         bounds AS (SELECT (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz),
         candidates AS (
           SELECT m.id, m.seat_id,
                  CASE
                    WHEN (m.due_fee_minor > 0 AND m.expiry_date < bounds.today - $3::int) THEN 'AUTO_SUSPEND_OVERDUE'
                    ELSE 'AUTO_SUSPEND_ABSENT'
                  END AS suspend_reason
             FROM public.admin_members m CROSS JOIN bounds
            WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.status::text = 'ACTIVE' AND m.deleted_at IS NULL
              AND (
                (m.due_fee_minor > 0 AND m.expiry_date < bounds.today - $3::int)
                OR (
                  $4::int > 0
                  AND m.consecutive_absent_days >= $4::int
                  AND EXISTS (
                    SELECT 1 FROM public.manager_member_attendances ma
                     WHERE ma.library_id = m.library_id AND ma.branch_id = m.branch_id AND ma.member_id = m.id
                       AND ma.deleted_at IS NULL AND ma.status::text = 'ABSENT'
                       AND ma.attendance_date >= bounds.today - (GREATEST($4::int, 1) + 1)
                       AND ma.attendance_date <= bounds.today
                  )
                )
              )
              AND NOT EXISTS (
                SELECT 1 FROM public.manager_payment_promises pp
                 WHERE pp.library_id = m.library_id AND pp.branch_id = m.branch_id AND pp.member_id = m.id
                   AND pp.status::text = 'PENDING' AND pp.promised_amount_minor > 0
                   AND pp.expected_date >= bounds.today AND pp.expected_date <= bounds.today + 30
                   AND pp.deleted_at IS NULL
              )
            ORDER BY m.id ASC FOR UPDATE OF m
         ),
         upd AS (
           UPDATE public.admin_members m
              SET status = 'SUSPENDED'::public.admin_members_status_enum,
                  status_changed_at = clock_timestamp(),
                  suspended_since = CURRENT_TIMESTAMP,
                  suspension_reason = c.suspend_reason,
                  seat_id = CASE WHEN $5::boolean THEN NULL ELSE m.seat_id END,
                  revision = m.revision + 1, updated_at = CURRENT_TIMESTAMP
             FROM candidates c WHERE m.id = c.id
            RETURNING c.id::text AS id, c.seat_id::text AS released_seat_id
         )
         SELECT id, released_seat_id FROM upd`,
        [rule.library_id, rule.branch_id, rule.overdue_grace_days, rule.max_consecutive_absent_days, rule.release_seat_on_suspend],
      )) as Array<{ id: string; released_seat_id?: string | null }>;

      const memberIds = updated.map((r) => r.id);
      if (memberIds.length > 0) {
        await manager.query(
          `UPDATE public.manager_member_subscriptions
              SET status = 'SUSPENDED'::public.manager_member_subscriptions_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = ANY($3::uuid[])
              AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
          [rule.library_id, rule.branch_id, memberIds],
        );
      }

      if (rule.release_seat_on_suspend && memberIds.length > 0) {
        const seatIds = Array.from(new Set(updated.map((r) => r.released_seat_id).filter((id): id is string => Boolean(id))));
        if (seatIds.length > 0) {
          await manager.query(
            `UPDATE public.admin_seats s SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = CURRENT_TIMESTAMP
              WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = ANY($3::uuid[]) AND s.deleted_at IS NULL
                AND s.status::text IN ('OCCUPIED', 'EXPIRING')
                AND NOT EXISTS (
                  SELECT 1 FROM public.admin_members om WHERE om.library_id = $1::uuid AND om.branch_id = $2::uuid
                    AND om.seat_id = s.id AND om.status::text = 'ACTIVE' AND om.deleted_at IS NULL
                )`,
            [rule.library_id, rule.branch_id, seatIds],
          );
        }
        await manager.query(
          `UPDATE public.manager_seat_allocation_history
              SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                  occupied_till = (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date,
                  updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = ANY($3::uuid[])
              AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
          [rule.library_id, rule.branch_id, memberIds],
        );
        await manager.query(
          `WITH freed_lockers AS (
             UPDATE public.admin_lockers
                SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_by_staff_id = NULL,
                    allotted_by_manager = NULL, allotted_date = NULL, expiry_date = NULL, key_number = NULL, seat_number = NULL,
                    revision = revision + 1, updated_at = CURRENT_TIMESTAMP
              WHERE library_id = $1::uuid AND branch_id = $2::uuid AND allotted_member_id = ANY($3::uuid[])
                AND status::text IN ('OCCUPIED', 'EXPIRED') AND deleted_at IS NULL
              RETURNING id
           )
           UPDATE public.admin_members SET locker_id = NULL, updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
              AND (id = ANY($3::uuid[]) OR locker_id IN (SELECT id FROM freed_lockers))
              AND locker_id IS NOT NULL AND NOT EXISTS (
                SELECT 1 FROM public.admin_lockers al WHERE al.library_id = $1::uuid AND al.id = public.admin_members.locker_id AND al.status::text IN ('OCCUPIED', 'EXPIRED') AND al.deleted_at IS NULL
              )`,
          [rule.library_id, rule.branch_id, memberIds],
        );
      }

      if (memberIds.length > 0) {
        const eventId = randomUUID();
        await manager.query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
           VALUES ($1::uuid, $2::uuid, 'FINANCE.AUTO_SUSPEND.EXECUTED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
          [randomUUID(), eventId, rule.branch_id, JSON.stringify({ eventId, libraryId: rule.library_id, branchId: rule.branch_id, source: 'SCHEDULER', suspendedCount: memberIds.length, memberIds })],
        );
      }
      return memberIds.length;
    });
    totalSuspended += count;
  }
  return totalSuspended;
}
