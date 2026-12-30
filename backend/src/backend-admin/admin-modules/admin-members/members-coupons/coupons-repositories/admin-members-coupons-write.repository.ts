// RESPONSIBILITY: Parameterized write SQL queries for admin_coupons, audit_logs, and outbox_events.
// FLOW: AdminMembersCouponsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_MEMBERS_COUPONS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import { AdminMembersCouponsTransactionFailedException } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-exceptions/admin-members-coupons.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapCouponRow } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import type {
  CouponAuditLogInput,
  CouponCreateInput,
  CouponOutboxEventInput,
  CouponSqlRow,
  CouponUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-types/admin-members-coupons.types.js';

const COUPON_RETURNING_COLS = `
  id::text AS id, library_id::text AS library_id, code,
  discount_type::text AS discount_type, discount_value, currency,
  used_count, max_uses, valid_from::text AS valid_from, valid_until::text AS valid_until, branch_applicability,
  status::text AS status, created_at`;

export async function insertCouponRecord(manager: EntityManager, input: CouponCreateInput): Promise<AdminMembersCouponDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_coupons
         (id, library_id, code, discount_type, discount_value, currency, used_count, max_uses, valid_from, valid_until, branch_applicability, status, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4::public.admin_coupons_discount_type_enum, $5::int, $6, 0, $7::int, $8::date, $9::date, $10, 'ACTIVE'::public.admin_coupons_status_enum, 0)
       RETURNING ${COUPON_RETURNING_COLS}`,
      [randomUUID(), input.libraryId, input.code, input.discountType, input.discountValue, input.currency, input.maxUses, input.validFrom ?? null, input.validUntil, input.branchApplicability],
    ),
  ) as CouponSqlRow[];
  if (!rows[0]) throw new AdminMembersCouponsTransactionFailedException();
  return mapCouponRow(rows[0]);
}

export async function updateCouponRecord(
  manager: EntityManager,
  libraryId: string,
  couponId: string,
  patch: CouponUpdatePatch,
): Promise<AdminMembersCouponDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_coupons
          SET status = COALESCE($3::public.admin_coupons_status_enum, status),
              max_uses = COALESCE($4::int, max_uses),
              valid_until = COALESCE($5::date, valid_until),
              valid_from = COALESCE($6::date, valid_from),
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING ${COUPON_RETURNING_COLS}`,
      [libraryId, couponId, patch.status ?? null, patch.maxUses ?? null, patch.validUntil ?? null, patch.validFrom ?? null],
    ),
  ) as CouponSqlRow[];
  return rows[0] ? mapCouponRow(rows[0]) : null;
}

export async function softDeleteCouponRecord(manager: EntityManager, libraryId: string, couponId: string): Promise<boolean> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_coupons
          SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [libraryId, couponId],
    ),
  ) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function insertCouponAuditLog(manager: EntityManager, input: CouponAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_coupon', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertCouponOutboxEvent(manager: EntityManager, input: CouponOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_MEMBERS_COUPONS_EVENT_SCHEMA_VERSION],
  );
}
