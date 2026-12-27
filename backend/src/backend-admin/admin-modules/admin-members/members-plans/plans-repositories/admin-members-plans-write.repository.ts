// RESPONSIBILITY: Parameterized write SQL queries for plans, pricing rules, audit_logs, and outbox_events.
// FLOW: AdminMembersPlansRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_MEMBERS_PLANS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import { AdminMembersPlansTransactionFailedException } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-exceptions/admin-members-plans.exceptions.js';
import { mapPlanRow } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import type {
  AdminMembershipPlanDbRow,
  AdminPlanAuditLogInput,
  AdminPlanCreateInput,
  AdminPlanOutboxEventInput,
  AdminPlanUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-types/admin-members-plans.types.js';

const PLAN_RETURNING_COLS = `
  id::text AS id, library_id::text AS library_id, name, price_minor::text AS price_minor, currency,
  duration_label, duration_days, features, shift_rates_minor, multi_shift_discount,
  branch_applicability, applicable_shift_ids, shift_selection_mode,
  compare_price_minor::text AS compare_price_minor, status::text AS status, created_at`;

export async function insertPlanRecord(
  manager: EntityManager,
  input: AdminPlanCreateInput,
): Promise<AdminMembersPlanDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_membership_plans
         (id, library_id, name, price_minor, currency, duration_label, duration_days, features,
          shift_rates_minor, multi_shift_discount, branch_applicability,
          applicable_shift_ids, shift_selection_mode, compare_price_minor, status, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4::bigint, $5, $6, $7::int, $8::jsonb,
               $9::jsonb, $10, $11, $12::jsonb, $13, $14::bigint, 'ACTIVE'::public.admin_membership_plans_status_enum, 0)
       RETURNING ${PLAN_RETURNING_COLS}`,
      [
        randomUUID(), input.libraryId, input.name, String(input.priceMinor), input.currency,
        input.durationLabel, input.durationDays, JSON.stringify(input.features),
        input.shiftRatesMinor ? JSON.stringify(input.shiftRatesMinor) : null,
        input.multiShiftDiscount, input.branchApplicability,
        JSON.stringify(input.applicableShiftIds), input.shiftSelectionMode,
        input.comparePriceMinor !== null ? String(input.comparePriceMinor) : null,
      ],
    ),
  ) as AdminMembershipPlanDbRow[];
  if (!rows[0]) throw new AdminMembersPlansTransactionFailedException();
  return mapPlanRow(rows[0]);
}

export async function updatePlanRecord(
  manager: EntityManager,
  libraryId: string,
  planId: string,
  patch: AdminPlanUpdatePatch,
): Promise<AdminMembersPlanDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_membership_plans
          SET name = COALESCE($3, name),
              price_minor = COALESCE($4::bigint, price_minor),
              duration_label = COALESCE($5, duration_label),
              duration_days = COALESCE($6::int, duration_days),
              features = COALESCE($7::jsonb, features),
              shift_rates_minor = CASE WHEN $12::boolean THEN $8::jsonb ELSE shift_rates_minor END,
              multi_shift_discount = CASE WHEN $13::boolean THEN $9 ELSE multi_shift_discount END,
              branch_applicability = COALESCE($10, branch_applicability),
              status = COALESCE($11::public.admin_membership_plans_status_enum, status),
              applicable_shift_ids = CASE WHEN $14::boolean THEN $15::jsonb ELSE applicable_shift_ids END,
              shift_selection_mode = CASE WHEN $16::boolean THEN $17 ELSE shift_selection_mode END,
              compare_price_minor = CASE WHEN $18::boolean THEN $19::bigint ELSE compare_price_minor END,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING ${PLAN_RETURNING_COLS}`,
      [
        libraryId, planId, patch.name ?? null,
        patch.priceMinor !== undefined ? String(patch.priceMinor) : null,
        patch.durationLabel ?? null, patch.durationDays ?? null,
        patch.features ? JSON.stringify(patch.features) : null,
        patch.shiftRatesMinor !== undefined ? (patch.shiftRatesMinor ? JSON.stringify(patch.shiftRatesMinor) : null) : null,
        patch.multiShiftDiscount !== undefined ? (patch.multiShiftDiscount || null) : null,
        patch.branchApplicability ?? null, patch.status ?? null,
        patch.shiftRatesMinor !== undefined,
        patch.multiShiftDiscount !== undefined,
        patch.applicableShiftIds !== undefined,
        patch.applicableShiftIds !== undefined ? JSON.stringify(patch.applicableShiftIds) : '[]',
        patch.shiftSelectionMode !== undefined,
        patch.shiftSelectionMode ?? 'ALL_SHIFTS',
        patch.comparePriceMinor !== undefined,
        patch.comparePriceMinor !== undefined && patch.comparePriceMinor !== null ? String(patch.comparePriceMinor) : null,
      ],
    ),
  ) as AdminMembershipPlanDbRow[];
  return rows[0] ? mapPlanRow(rows[0]) : null;
}

export async function softDeletePlanRecord(manager: EntityManager, libraryId: string, planId: string): Promise<boolean> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_membership_plans
          SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [libraryId, planId],
    ),
  ) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function upsertPricingRulesRecord(
  manager: EntityManager,
  libraryId: string,
  config: AdminMembersPricingRulesDomain,
): Promise<{ id: string; config: AdminMembersPricingRulesDomain }> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_library_pricing_rules (id, library_id, config, revision)
       VALUES ($1::uuid, $2::uuid, $3::jsonb, 0)
       ON CONFLICT (library_id) WHERE deleted_at IS NULL
       DO UPDATE SET config = EXCLUDED.config, revision = admin_library_pricing_rules.revision + 1, updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, config`,
      [randomUUID(), libraryId, JSON.stringify(config)],
    ),
  ) as Array<{ id: string; config: AdminMembersPricingRulesDomain }>;
  if (!rows[0]) throw new AdminMembersPlansTransactionFailedException();
  return rows[0];
}

export async function insertPlanAuditLog(manager: EntityManager, input: AdminPlanAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
    [
      randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
      input.resourceType, input.resourceId, input.requestId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      JSON.stringify(input.newValue),
    ],
  );
}

export async function insertPlanOutboxEvent(manager: EntityManager, input: AdminPlanOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_MEMBERS_PLANS_EVENT_SCHEMA_VERSION],
  );
}
