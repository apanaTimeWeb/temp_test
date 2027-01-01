// RESPONSIBILITY: Parameterized write SQL queries for auto-suspend rules, suspensions, seat releases, audit, and outbox.
// FLOW: AdminFinanceAutoSuspendRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { ConflictException } from '@nestjs/common';

import {
  ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_TIMEZONE,
  ADMIN_FINANCE_AUTO_SUSPEND_EVENT_SCHEMA_VERSION,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import { AdminFinanceAutoSuspendTransactionFailedException } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapAutoSuspendRuleRow } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';
import type {
  AutoSuspendAuditLogInput,
  AutoSuspendOutboxEventInput,
  AutoSuspendRuleSqlRow,
  AutoSuspendUpsertInput,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-types/admin-finance-auto-suspend.types.js';

export async function upsertAutoSuspendRuleRow(
  manager: EntityManager,
  input: AutoSuspendUpsertInput,
): Promise<AdminFinanceAutoSuspendRuleDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_auto_suspend_rules (id, library_id, branch_id, enabled, overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, send_whatsapp_warning, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 0)
       ON CONFLICT (library_id, branch_id) WHERE deleted_at IS NULL
       DO UPDATE SET enabled = EXCLUDED.enabled, overdue_grace_days = EXCLUDED.overdue_grace_days,
         max_consecutive_absent_days = EXCLUDED.max_consecutive_absent_days, release_seat_on_suspend = EXCLUDED.release_seat_on_suspend,
         send_whatsapp_warning = EXCLUDED.send_whatsapp_warning, revision = public.admin_auto_suspend_rules.revision + 1, updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, enabled,
                 overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, send_whatsapp_warning, updated_at`,
      [randomUUID(), input.libraryId, input.branchId, input.enabled, input.overdueGraceDays, input.maxConsecutiveAbsentDays, input.releaseSeatOnSuspend, Boolean(input.sendWhatsappWarning)],
    ),
  ) as AutoSuspendRuleSqlRow[];
  if (!rows[0]) throw new AdminFinanceAutoSuspendTransactionFailedException();
  return mapAutoSuspendRuleRow(rows[0]);
}

export async function executeAutoSuspendUpdates(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  rule: AdminFinanceAutoSuspendRuleDomain,
): Promise<string[]> {
  const updated = extractReturningRows(
    await manager.query(
      `WITH tenant_tz AS (
         SELECT COALESCE(
           (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
           $6::text
         ) AS tz
       ),
       bounds AS (
         SELECT (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz
       ),
       candidates AS (
         SELECT m.id, m.seat_id,
                CASE
                  WHEN (m.due_fee_minor > 0 AND m.expiry_date < bounds.today - $3::int) THEN 'AUTO_SUSPEND_OVERDUE'
                  ELSE 'AUTO_SUSPEND_ABSENT'
                END AS suspend_reason
           FROM public.admin_members m
           CROSS JOIN bounds
          WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid
            AND m.status::text = 'ACTIVE' AND m.deleted_at IS NULL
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
               WHERE pp.library_id = m.library_id AND pp.member_id = m.id
                 AND pp.status::text = 'PENDING' AND pp.promised_amount_minor > 0
                 AND pp.expected_date >= bounds.today AND pp.expected_date <= bounds.today + 30
                 AND pp.deleted_at IS NULL
            )
            AND NOT EXISTS (
              SELECT 1 FROM public.manager_member_subscriptions sub
               WHERE sub.library_id = m.library_id AND sub.branch_id = m.branch_id AND sub.member_id = m.id
                 AND sub.status::text = 'ACTIVE' AND sub.end_date >= bounds.today
                 AND sub.end_date > COALESCE(m.expiry_date, bounds.today - 1)
                 AND sub.deleted_at IS NULL
            )
            AND NOT EXISTS (
              SELECT 1 FROM public.manager_member_attendances ma
               WHERE ma.library_id = m.library_id AND ma.branch_id = m.branch_id AND ma.member_id = m.id
                 AND ma.attendance_date = bounds.today
                 AND ma.status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'LATE', 'OVERSTAY')
                 AND ma.deleted_at IS NULL
            )
          ORDER BY m.id ASC
          FOR UPDATE OF m
       ),
       upd AS (
         UPDATE public.admin_members m
            SET status = 'SUSPENDED'::public.admin_members_status_enum,
                status_changed_at = clock_timestamp(), suspended_since = NOW(),
                suspension_reason = c.suspend_reason,
                seat_id = CASE WHEN $5::boolean THEN NULL ELSE m.seat_id END,
                revision = m.revision + 1, updated_at = CURRENT_TIMESTAMP
           FROM candidates c
          WHERE m.id = c.id
          RETURNING c.id::text AS id, c.seat_id::text AS released_seat_id
       )
       SELECT id, released_seat_id FROM upd`,
      [libraryId, branchId, rule.overdueGraceDays, rule.maxConsecutiveAbsentDays, rule.releaseSeatOnSuspend, ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_TIMEZONE],
    ),
  ) as Array<{ id: string; released_seat_id?: string | null }>;

  const suspendedIds = updated.map((r) => r.id);
  if (suspendedIds.length > 0) {
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'SUSPENDED'::public.manager_member_subscriptions_status_enum, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = ANY($3::uuid[])
          AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
      [libraryId, branchId, suspendedIds],
    );
  }
  if (rule.releaseSeatOnSuspend && suspendedIds.length > 0) {
    const releasedSeatIds = Array.from(new Set(updated.map((r) => r.released_seat_id).filter((id): id is string => typeof id === 'string' && id.length > 0)));
    if (releasedSeatIds.length > 0) {
      await manager.query(
        `UPDATE public.admin_seats s SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = ANY($3::uuid[]) AND s.deleted_at IS NULL
            AND s.status::text IN ('OCCUPIED', 'EXPIRING')
            AND NOT EXISTS (SELECT 1 FROM public.admin_members om WHERE om.library_id = $1::uuid AND om.branch_id = $2::uuid AND om.seat_id = s.id AND om.status::text = 'ACTIVE' AND om.deleted_at IS NULL)`,
        [libraryId, branchId, releasedSeatIds],
      );
    }
    await manager.query(
      `UPDATE public.manager_seat_allocation_history SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
              occupied_till = COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $4::text))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), (NOW() AT TIME ZONE $4::text)::date), updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = ANY($3::uuid[]) AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
      [libraryId, branchId, suspendedIds, ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_TIMEZONE],
    );
    // OPS-03: Preserve occupied lockers and key_number tags until key return/deposit settlement (never silently wipe paid lockers).
  }
  return suspendedIds;
}

export async function restoreSuspendedMemberRow(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<{ id: string; status: string } | null> {
  // OPS-03: Block restoring actively blacklisted members.
  const banRows = (await manager.query(
    `SELECT bl.id::text AS id
       FROM public.admin_members m
       JOIN public.admin_blacklist_entries bl
         ON bl.library_id = m.library_id AND bl.deleted_at IS NULL AND bl.status::text = 'BLACKLISTED'
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = m.branch_id)
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
        AND (bl.member_id = m.id OR (LENGTH(REGEXP_REPLACE(COALESCE(m.phone, ''), '\\D', '', 'g')) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = RIGHT(REGEXP_REPLACE(COALESCE(m.phone, ''), '\\D', '', 'g'), 10)))
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND ($3::uuid IS NULL OR m.branch_id = $3::uuid) AND m.deleted_at IS NULL
      LIMIT 1`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ id: string }>;
  if (banRows[0]) {
    throw new ConflictException('Cannot restore member: active blacklist entry exists.');
  }
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum,
              status_changed_at = clock_timestamp(),
              suspended_since = NULL,
              suspension_reason = NULL,
              consecutive_absent_days = 0,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text = 'SUSPENDED' AND deleted_at IS NULL
        RETURNING id::text AS id, status::text AS status`,
      [libraryId, memberId, branchId ?? null],
    ),
  ) as Array<{ id: string; status: string }>;
  const restored = rows[0] ?? null;
  if (restored) {
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'ACTIVE'::public.manager_member_subscriptions_status_enum, updated_at = CURRENT_TIMESTAMP
        WHERE id = (
          SELECT s.id FROM public.manager_member_subscriptions s
           WHERE s.library_id = $1::uuid AND s.member_id = $2::uuid
             AND ($3::uuid IS NULL OR s.branch_id = $3::uuid)
             AND s.status::text = 'SUSPENDED' AND s.deleted_at IS NULL
             AND s.end_date >= COALESCE(
               (SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date
                  FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
               CURRENT_DATE
             )
           ORDER BY s.end_date DESC, s.created_at DESC
           LIMIT 1
        )`,
      [libraryId, memberId, branchId ?? null],
    );
  }
  return restored;
}

export async function insertAutoSuspendAuditLog(manager: EntityManager, input: AutoSuspendAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_auto_suspend', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertAutoSuspendOutboxEvent(manager: EntityManager, input: AutoSuspendOutboxEventInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload), ADMIN_FINANCE_AUTO_SUSPEND_EVENT_SCHEMA_VERSION],
  );
}
