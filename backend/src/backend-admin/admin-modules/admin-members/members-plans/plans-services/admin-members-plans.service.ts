// RESPONSIBILITY: Service orchestrating membership plans CRUD, pricing rules, locks, audit logs, and outbox events.
// FLOW: controllers -> AdminMembersPlansService -> AdminMembersPlansRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_MEMBERS_PLANS_EVENTS } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans-events.constants.js';
import {
  ADMIN_MEMBERS_PLANS_DEFAULT_CURRENCY,
  ADMIN_MEMBERS_PLANS_MESSAGES,
  PLAN_UUID_RE,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import {
  AdminMembersPlanCreateDto,
  AdminMembersPlanUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { AdminMembersPricingRulesUpsertDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans-pricing-rules.dto.js';
import {
  AdminMembersPlansConflictException,
  AdminMembersPlansDatabaseUnavailableException,
  AdminMembersPlansNotFoundException,
  AdminMembersPlansTransactionFailedException,
  AdminMembersPlansUnauthorizedException,
  AdminMembersPlansValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-exceptions/admin-members-plans.exceptions.js';
import { AdminMembersPlansRepository } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import type { AdminPlanActorContext } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-types/admin-members-plans.types.js';

@Injectable()
export class AdminMembersPlansService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersPlansRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !PLAN_UUID_RE.test(t)) {
      throw new AdminMembersPlansValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminPlanActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !PLAN_UUID_RE.test(actorId)) throw new AdminMembersPlansUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersPlansDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersPlansValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminMembersPlansValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }
    return dto;
  }

  private assertShiftRates(rates?: Record<string, number>): void {
    if (!rates) return;
    for (const [k, v] of Object.entries(rates)) {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || !Number.isInteger(v)) {
        throw new AdminMembersPlansValidationException(`Invalid shiftRatesMinor.${k}; expected non-negative integer`);
      }
    }
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminMembersPlansConflictException('Membership plan with this name already exists');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminMembersPlansValidationException('Invalid plan data reference or constraint');
    throw new AdminMembersPlansTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists tenant-scoped membership plans with escaped search and subscriber counts. */
  async listPlans(libraryId?: string, status?: string, page?: number, limit?: number, search?: string): Promise<ApiSuccess<AdminMembersPlanDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, { libraryId: validLibraryId, status: status?.trim().toUpperCase() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined });
      return { success: true, message: ADMIN_MEMBERS_PLANS_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a membership plan atomically with audit trail and outbox event. */
  async createPlan(libraryId: string | undefined, rawInput: unknown, actor?: AdminPlanActorContext): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersPlanCreateDto, rawInput);
    if (!dto.name.trim() || !dto.durationLabel.trim()) throw new AdminMembersPlansValidationException('Plan name and durationLabel must not be blank');
    this.assertShiftRates(dto.shiftRatesMinor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const created = await this.repository.createPlan(manager, {
          libraryId: validLibraryId, name: dto.name.trim(), priceMinor: dto.priceMinor, currency: dto.currency ?? ADMIN_MEMBERS_PLANS_DEFAULT_CURRENCY,
          durationLabel: dto.durationLabel.trim(), durationDays: dto.durationDays, features: dto.features ?? [],
          shiftRatesMinor: dto.shiftRatesMinor ?? null, multiShiftDiscount: dto.multiShiftDiscount?.trim() ?? null,
          branchApplicability: dto.branchApplicability?.trim() ?? 'ALL',
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_PLANS_EVENTS.CREATED,
          resourceType: 'admin_membership_plan', resourceId: created.id, requestId, oldValue: null,
          newValue: { name: created.name, priceMinor: created.priceMinor, status: created.status },
          payload: { libraryId: validLibraryId, planId: created.id, name: created.name },
        });
        return { success: true, message: ADMIN_MEMBERS_PLANS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates a membership plan under FOR UPDATE lock with audit trail and outbox event. */
  async updatePlan(libraryId: string | undefined, planId: string, rawInput: unknown, actor?: AdminPlanActorContext): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validPlanId = this.assertUuid(planId, 'planId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersPlanUpdateDto, rawInput);
    if (dto.name !== undefined && !dto.name.trim()) throw new AdminMembersPlansValidationException('Plan name must not be blank');
    if (dto.durationLabel !== undefined && !dto.durationLabel.trim()) throw new AdminMembersPlansValidationException('durationLabel must not be blank');
    this.assertShiftRates(dto.shiftRatesMinor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validPlanId);
        if (!existing) throw new AdminMembersPlansNotFoundException('Membership plan not found');
        const updated = await this.repository.updatePlan(manager, validLibraryId, validPlanId, {
          name: dto.name?.trim(), priceMinor: dto.priceMinor, durationLabel: dto.durationLabel?.trim(),
          durationDays: dto.durationDays, features: dto.features, shiftRatesMinor: dto.shiftRatesMinor,
          multiShiftDiscount: dto.multiShiftDiscount?.trim(), branchApplicability: dto.branchApplicability?.trim(), status: dto.status,
        });
        if (!updated) throw new AdminMembersPlansNotFoundException('Membership plan not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_PLANS_EVENTS.UPDATED,
          resourceType: 'admin_membership_plan', resourceId: updated.id, requestId,
          oldValue: { name: existing.name, priceMinor: String(existing.price_minor), status: existing.status },
          newValue: { name: updated.name, priceMinor: updated.priceMinor, status: updated.status },
          payload: { libraryId: validLibraryId, planId: updated.id, status: updated.status },
        });
        return { success: true, message: ADMIN_MEMBERS_PLANS_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes a membership plan under FOR UPDATE lock with audit trail and outbox event. */
  async deletePlan(libraryId: string | undefined, planId: string, actor?: AdminPlanActorContext): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validPlanId = this.assertUuid(planId, 'planId');
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validPlanId);
        if (!existing) throw new AdminMembersPlansNotFoundException('Membership plan not found');
        const deleted = await this.repository.softDeletePlan(manager, validLibraryId, validPlanId);
        if (!deleted) throw new AdminMembersPlansNotFoundException('Membership plan not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_PLANS_EVENTS.DELETED,
          resourceType: 'admin_membership_plan', resourceId: validPlanId, requestId,
          oldValue: { name: existing.name, status: existing.status }, newValue: { deleted: true },
          payload: { libraryId: validLibraryId, planId: validPlanId },
        });
        return { success: true, message: ADMIN_MEMBERS_PLANS_MESSAGES.DELETED, data: { deleted: true }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Reads tenant pricing rules JSON configuration. */
  async getPricingRules(libraryId?: string): Promise<ApiSuccess<AdminMembersPricingRulesDomain | null>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const config = await this.repository.getPricingRules(ds.manager, validLibraryId);
      return { success: true, message: ADMIN_MEMBERS_PLANS_MESSAGES.PRICING_RULES_RETRIEVED, data: config, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Upserts tenant pricing rules atomically with audit trail and outbox event. */
  async upsertPricingRules(libraryId: string | undefined, rawInput: unknown, actor?: AdminPlanActorContext): Promise<ApiSuccess<AdminMembersPricingRulesDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersPricingRulesUpsertDto, rawInput);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const previous = await this.repository.getPricingRules(manager, validLibraryId);
        const saved = await this.repository.upsertPricingRules(manager, validLibraryId, {
          shifts: dto.shifts, durationTiers: dto.durationTiers, lockerMonthlyFee: dto.lockerMonthlyFee,
          reservedSeatMonthlyFee: dto.reservedSeatMonthlyFee, multiShiftDiscountPercent: dto.multiShiftDiscountPercent,
          defaultRegistrationFee: dto.defaultRegistrationFee, defaultSecurityDeposit: dto.defaultSecurityDeposit,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_PLANS_EVENTS.PRICING_RULES_UPDATED,
          resourceType: 'admin_library_pricing_rules', resourceId: saved.id, requestId,
          oldValue: previous ? { shiftCount: previous.shifts.length, tierCount: previous.durationTiers.length } : null,
          newValue: { shiftCount: saved.config.shifts.length, tierCount: saved.config.durationTiers.length },
          payload: { libraryId: validLibraryId, pricingRulesId: saved.id },
        });
        return { success: true, message: ADMIN_MEMBERS_PLANS_MESSAGES.PRICING_RULES_SAVED, data: saved.config, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
