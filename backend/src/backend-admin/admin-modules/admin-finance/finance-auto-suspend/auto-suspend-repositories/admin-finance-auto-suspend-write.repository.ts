// RESPONSIBILITY: Parameterized write SQL queries for auto-suspend rules, suspensions, seat releases, audit, and outbox.
// FLOW: AdminFinanceAutoSuspendRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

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
         SELECT m.id, m.seat_id
           FROM public.admin_members m
           CROSS JOIN bounds
          WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid
            AND m.status::text = 'ACTIVE' AND m.deleted_at IS NULL
            AND (
              (m.due_fee_minor > 0 AND m.expiry_date < bounds.today - $3::int)
              OR m.consecutive_absent_days >= $4::int
            )
            AND NOT EXISTS (
              SELECT 1 FROM public.manager_payment_promises pp
               WHERE pp.library_id = m.library_id AND pp.member_id = m.id
                 AND pp.status::text = 'PENDING' AND pp.expected_date >= bounds.today
                 AND pp.deleted_at IS NULL
            )
          ORDER BY m.id ASC
          FOR UPDATE OF m
       ),
       upd AS (
         UPDATE public.admin_members m
            SET status = 'SUSPENDED'::public.admin_members_status_enum,
                status_changed_at = clock_timestamp(), suspended_since = NOW(),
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
          SET status = 'SUSPENDED'::public.manager_member_subscriptions_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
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
      [libraryId, branchId, suspendedIds],
    );
  }
  return suspendedIds;
}

export async function restoreSuspendedMemberRow(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<{ id: string; status: string } | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum,
              status_changed_at = clock_timestamp(),
              suspended_since = NULL,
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
      `UPDATE public.manager_member_subscriptions SET status = 'ACTIVE'::public.manager_member_subscriptions_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND status::text = 'SUSPENDED' AND deleted_at IS NULL`,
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
