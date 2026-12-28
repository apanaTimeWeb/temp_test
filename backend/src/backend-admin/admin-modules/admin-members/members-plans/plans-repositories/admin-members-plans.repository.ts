// RESPONSIBILITY: Thin repository facade delegating membership plan SQL to read/write modules (Rule 7, Rule 75).
// FLOW: AdminMembersPlansService -> AdminMembersPlansRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  countValidTenantShifts,
  hasActivePlanSubscribers,
  lockPlanForUpdate,
  queryPlanShiftOptions,
  queryPlansKpis,
  queryPlansList,
  queryPricingRules,
  resolvePlanScopeBranchId,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-read.repository.js';
import {
  insertPlanAuditLog,
  insertPlanOutboxEvent,
  insertPlanRecord,
  softDeletePlanRecord,
  updatePlanRecord,
  upsertPricingRulesRecord,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersPlanDomain,
  AdminMembersPlanShiftOptionDomain,
  AdminMembersPlansKpisDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import type {
  AdminMembershipPlanDbRow,
  AdminPlanAuditLogInput,
  AdminPlanCreateInput,
  AdminPlanListFilter,
  AdminPlanOutboxEventInput,
  AdminPlanUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-types/admin-members-plans.types.js';

@Injectable()
export class AdminMembersPlansRepository {
  /** Lists tenant-scoped plans with active subscriber counts and deterministic sorting. */
  listByLibraryId(manager: EntityManager, filter: AdminPlanListFilter): Promise<{ items: AdminMembersPlanDomain[]; total: number }> {
    return queryPlansList(manager, filter);
  }
  /** Returns tenant-scoped plan KPI counts (optional branchId scopes active subscribers). */
  getKpis(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminMembersPlansKpisDomain> {
    return queryPlansKpis(manager, libraryId, branchId);
  }
  /** Locks an active membership plan row with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, planId: string): Promise<AdminMembershipPlanDbRow | null> {
    return lockPlanForUpdate(manager, libraryId, planId);
  }
  /** Inserts a new active membership plan. */
  createPlan(manager: EntityManager, input: AdminPlanCreateInput): Promise<AdminMembersPlanDomain> {
    return insertPlanRecord(manager, input);
  }
  /** Updates a membership plan scoped to libraryId. */
  updatePlan(manager: EntityManager, libraryId: string, planId: string, patch: AdminPlanUpdatePatch): Promise<AdminMembersPlanDomain | null> {
    return updatePlanRecord(manager, libraryId, planId, patch);
  }
  /** Soft-deletes a membership plan scoped to libraryId. */
  softDeletePlan(manager: EntityManager, libraryId: string, planId: string): Promise<boolean> {
    return softDeletePlanRecord(manager, libraryId, planId);
  }
  /** Checks whether any ACTIVE member is subscribed to the plan. */
  hasActiveSubscribers(manager: EntityManager, libraryId: string, planId: string): Promise<boolean> {
    return hasActivePlanSubscribers(manager, libraryId, planId);
  }
  /** Reads tenant pricing rules JSON config. */
  getPricingRules(manager: EntityManager, libraryId: string): Promise<AdminMembersPricingRulesDomain | null> {
    return queryPricingRules(manager, libraryId);
  }
  /** Lists active tenant shifts directly for plan shift-binding UI (zero cross-submodule coupling). */
  listShiftOptions(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminMembersPlanShiftOptionDomain[]> {
    return queryPlanShiftOptions(manager, libraryId, branchId);
  }
  /** Resolves an optional branch UUID from branchApplicability string (UUID or name). */
  resolveBranchScopeId(manager: EntityManager, libraryId: string, branchApplicability?: string | null): Promise<string | undefined> {
    return resolvePlanScopeBranchId(manager, libraryId, branchApplicability);
  }
  /** Counts how many supplied shift UUIDs belong to active tenant shifts (optional branch check). */
  countValidShifts(manager: EntityManager, libraryId: string, shiftIds: string[], branchId?: string): Promise<number> {
    return countValidTenantShifts(manager, libraryId, shiftIds, branchId);
  }
  /** Upserts tenant pricing rules config using partial unique library_id constraint. */
  upsertPricingRules(manager: EntityManager, libraryId: string, config: AdminMembersPricingRulesDomain): Promise<{ id: string; config: AdminMembersPricingRulesDomain }> {
    return upsertPricingRulesRecord(manager, libraryId, config);
  }
  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  writeAuditLog(manager: EntityManager, input: AdminPlanAuditLogInput): Promise<void> {
    return insertPlanAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: AdminPlanOutboxEventInput): Promise<void> {
    return insertPlanOutboxEvent(manager, input);
  }
}
