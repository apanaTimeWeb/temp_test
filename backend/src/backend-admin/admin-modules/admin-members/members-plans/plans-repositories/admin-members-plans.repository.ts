// RESPONSIBILITY: Repository for TENANT_DB admin_membership_plans (Rule 7).
// FLOW: AdminMembersPlansService -> AdminMembersPlansRepository -> PostgreSQL (admin_membership_plans)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminMembersPlansMapper,
  type AdminMembershipPlanDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

@Injectable()
export class AdminMembersPlansRepository {
  constructor(private readonly mapper: AdminMembersPlansMapper) {}

  /**
   * [Scope: TENANT_DB] Lists membership plans for a tenant with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminMembersPlanDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (status) {
      params.push(status);
      whereSql += ` AND status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (name ILIKE $${idx} OR duration_label ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_membership_plans${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT p.id::text AS id, p.library_id::text AS library_id, p.name, p.price_minor::text AS price_minor, p.currency,
              p.duration_label, p.duration_days, p.features, p.shift_rates_minor, p.multi_shift_discount,
              p.branch_applicability, p.status,
              (SELECT COUNT(*)::int FROM public.admin_members am WHERE am.library_id = p.library_id AND am.plan_id = p.id AND am.status = 'ACTIVE' AND am.deleted_at IS NULL) AS subscribers,
              p.created_at
       FROM public.admin_membership_plans p${whereSql}
       ORDER BY p.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminMembershipPlanDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Creates a membership plan.
   */
  async createPlan(
    manager: EntityManager,
    input: {
      libraryId: string;
      name: string;
      priceMinor: number;
      currency: string;
      durationLabel: string;
      durationDays: number;
      features: string[];
      shiftRatesMinor?: Record<string, number> | null;
      multiShiftDiscount?: string | null;
      branchApplicability?: string | null;
    },
  ): Promise<AdminMembersPlanDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_membership_plans
        (id, library_id, name, price_minor, currency, duration_label, duration_days, features, shift_rates_minor, multi_shift_discount, branch_applicability, status, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4::bigint, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11, 'ACTIVE', 0)
       RETURNING id::text AS id, library_id::text AS library_id, name, price_minor::text AS price_minor, currency,
                 duration_label, duration_days, features, shift_rates_minor, multi_shift_discount,
                 branch_applicability, status, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.name,
        String(input.priceMinor),
        input.currency,
        input.durationLabel,
        input.durationDays,
        JSON.stringify(input.features),
        input.shiftRatesMinor ? JSON.stringify(input.shiftRatesMinor) : null,
        input.multiShiftDiscount ?? null,
        input.branchApplicability ?? null,
      ],
    )) as AdminMembershipPlanDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('PLAN_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates a membership plan scoped to libraryId.
   */
  async updatePlan(
    manager: EntityManager,
    libraryId: string,
    planId: string,
    patch: {
      name?: string;
      priceMinor?: number;
      durationLabel?: string;
      durationDays?: number;
      features?: string[];
      shiftRatesMinor?: Record<string, number>;
      multiShiftDiscount?: string;
      branchApplicability?: string;
      status?: string;
    },
  ): Promise<AdminMembersPlanDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_membership_plans
       SET name = COALESCE($3, name),
           price_minor = COALESCE($4::bigint, price_minor),
           duration_label = COALESCE($5, duration_label),
           duration_days = COALESCE($6::int, duration_days),
           features = COALESCE($7::jsonb, features),
           shift_rates_minor = COALESCE($8::jsonb, shift_rates_minor),
           multi_shift_discount = COALESCE($9, multi_shift_discount),
           branch_applicability = COALESCE($10, branch_applicability),
           status = COALESCE($11, status),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, name, price_minor::text AS price_minor, currency,
                 duration_label, duration_days, features, shift_rates_minor, multi_shift_discount,
                 branch_applicability, status, created_at`,
      [
        libraryId,
        planId,
        patch.name ?? null,
        patch.priceMinor !== undefined ? String(patch.priceMinor) : null,
        patch.durationLabel ?? null,
        patch.durationDays ?? null,
        patch.features ? JSON.stringify(patch.features) : null,
        patch.shiftRatesMinor ? JSON.stringify(patch.shiftRatesMinor) : null,
        patch.multiShiftDiscount ?? null,
        patch.branchApplicability ?? null,
        patch.status ?? null,
      ],
    )) as AdminMembershipPlanDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a membership plan scoped to libraryId.
   */
  async softDeletePlan(manager: EntityManager, libraryId: string, planId: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_membership_plans
       SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, planId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  async getPricingRules(manager: EntityManager, libraryId: string): Promise<AdminMembersPricingRulesDomain | null> {
    const rows = (await manager.query(
      `SELECT config
       FROM public.admin_library_pricing_rules
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as Array<{ config: AdminMembersPricingRulesDomain }>;
    return rows[0]?.config ?? null;
  }

  async upsertPricingRules(
    manager: EntityManager,
    libraryId: string,
    config: AdminMembersPricingRulesDomain,
  ): Promise<AdminMembersPricingRulesDomain> {
    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_library_pricing_rules (id, library_id, config, revision)
         VALUES ($1::uuid, $2::uuid, $3::jsonb, 0)
         ON CONFLICT (library_id) WHERE deleted_at IS NULL
         DO UPDATE SET config = EXCLUDED.config, revision = admin_library_pricing_rules.revision + 1, updated_at = CURRENT_TIMESTAMP
         RETURNING config`,
        [randomUUID(), libraryId, JSON.stringify(config)],
      ),
    ) as Array<{ config: AdminMembersPricingRulesDomain }>;
    if (!rows[0]) throw new InternalServerErrorException('PRICING_RULES_UPSERT_EMPTY');
    return rows[0].config;
  }
}
