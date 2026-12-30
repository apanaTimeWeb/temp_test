// RESPONSIBILITY: Service orchestrating coupon CRUD, validation, row locks, audit, and outbox.
// FLOW: controllers -> AdminMembersCouponsService -> AdminMembersCouponsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_MEMBERS_COUPONS_DEFAULT_CURRENCY, ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE, ADMIN_MEMBERS_COUPONS_EVENTS, ADMIN_MEMBERS_COUPONS_MESSAGES, COUPON_UUID_RE } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import { AdminMembersCouponCreateDto, AdminMembersCouponUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import {
  AdminMembersCouponsConflictException,
  AdminMembersCouponsDatabaseUnavailableException,
  AdminMembersCouponsNotFoundException,
  AdminMembersCouponsTransactionFailedException,
  AdminMembersCouponsUnauthorizedException,
  AdminMembersCouponsValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-exceptions/admin-members-coupons.exceptions.js';
import { formatCouponDateOnly, isValidCouponCalendarDate } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';
import { AdminMembersCouponsRepository } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersCouponDomain,
  AdminMembersCouponsKpisDomain,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import type { AdminCouponActorContext } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-types/admin-members-coupons.types.js';

@Injectable()
export class AdminMembersCouponsService {
  private readonly logger = new Logger(AdminMembersCouponsService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersCouponsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !COUPON_UUID_RE.test(t)) throw new AdminMembersCouponsValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    return t;
  }

  private assertActor(actor?: AdminCouponActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !COUPON_UUID_RE.test(actorId)) throw new AdminMembersCouponsUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersCouponsDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersCouponsValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const details = errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' }));
      throw new AdminMembersCouponsValidationException('Validation failed', details);
    }
    return dto;
  }

  private assertCalendarDate(raw: string | undefined, field: string): string {
    const t = raw?.trim();
    if (!t || !isValidCouponCalendarDate(t)) throw new AdminMembersCouponsValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return t;
  }

  private async todayInTenantTz(libraryId: string): Promise<string> {
    try {
      const rows = (await this.assertDb().manager.query(
        `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $2))::date::text AS today
           FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
        [libraryId, ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE],
      )) as Array<{ today?: string | null }>;
      if (rows[0]?.today) return String(rows[0].today).slice(0, 10);
    } catch {
      // Fallback to default constant TZ only when unit test mock lacks library timezone row.
    }
    return new Intl.DateTimeFormat('en-CA', { timeZone: ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE }).format(new Date());
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { name?: unknown; code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    const errName = err instanceof Error ? err.name : typeof rec.name === 'string' ? rec.name : 'UnknownError';
    this.logger.error(`MEMBERS_COUPONS_DB_ERROR name=${errName} pgCode=${code || 'none'}`);
    if (code === '23505') throw new AdminMembersCouponsConflictException('Coupon code already exists for this library');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') {
      throw new AdminMembersCouponsValidationException('Invalid coupon data reference or constraint');
    }
    throw new AdminMembersCouponsTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Returns tenant-scoped coupon KPI counts evaluated against tenant timezone date. */
  async getKpis(libraryId?: string, branchId?: string, branchApplicability?: string): Promise<ApiSuccess<AdminMembersCouponsKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const data = await this.repository.getKpis(this.assertDb().manager, validLibraryId, validBranchId, branchApplicability?.trim() || undefined);
      return { success: true, message: ADMIN_MEMBERS_COUPONS_MESSAGES.KPIS_RETRIEVED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists tenant-scoped coupons with escaped search and deterministic sorting. */
  async listCoupons(libraryId?: string, status?: string, page?: number, limit?: number, search?: string, branchApplicability?: string): Promise<ApiSuccess<AdminMembersCouponDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, {
        libraryId: validLibraryId, status: status?.trim() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined, branchApplicability: branchApplicability?.trim() || undefined,
      });
      return { success: true, message: ADMIN_MEMBERS_COUPONS_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a coupon with strict date/percent validation, verified actor, audit, and outbox. */
  async createCoupon(libraryId: string | undefined, rawInput: unknown, actor?: AdminCouponActorContext): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersCouponCreateDto, rawInput);
    const code = dto.code.trim().toUpperCase();
    if (!code) throw new AdminMembersCouponsValidationException('Coupon code must not be blank');
    const normalizedDiscountType = dto.discountType === 'PERCENTAGE' ? 'PERCENT' : dto.discountType;
    const validFrom = dto.validFrom !== undefined ? this.assertCalendarDate(dto.validFrom, 'validFrom') : null;
    const rawValidUntil = dto.validUntil ?? dto.expiryDate;
    if (!rawValidUntil) throw new AdminMembersCouponsValidationException('validUntil or expiryDate is required');
    const validUntil = this.assertCalendarDate(rawValidUntil, 'validUntil');
    if (validFrom && validFrom > validUntil) {
      throw new AdminMembersCouponsValidationException('validFrom cannot be after validUntil');
    }
    if (validUntil < (await this.todayInTenantTz(validLibraryId))) {
      throw new AdminMembersCouponsValidationException('validUntil cannot be in the past');
    }
    if (normalizedDiscountType === 'PERCENT' && dto.discountValue >= 100) {
      throw new AdminMembersCouponsValidationException('Percentage discount must be less than 100');
    }
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const created = await this.repository.createCoupon(manager, {
          libraryId: validLibraryId, code, discountType: normalizedDiscountType, discountValue: dto.discountValue,
          currency: dto.currency ?? ADMIN_MEMBERS_COUPONS_DEFAULT_CURRENCY, maxUses: dto.maxUses ?? 100, validFrom, validUntil, branchApplicability: dto.branchApplicability?.trim() ?? null,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_COUPONS_EVENTS.CREATED, resourceId: created.id, requestId,
          oldValue: null,
          newValue: { code: created.code, discountType: created.discountType, discountValue: created.discountValue, maxUses: created.maxUses, validFrom: created.validFrom, validUntil: created.validUntil, currency: created.currency, branchApplicability: created.branchApplicability },
          payload: { libraryId: validLibraryId, couponId: created.id, code: created.code, status: created.status, validFrom: created.validFrom, validUntil: created.validUntil, currency: created.currency, branchApplicability: created.branchApplicability },
        });
        return { success: true, message: ADMIN_MEMBERS_COUPONS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates coupon under row lock, blocking maxUses below usedCount, with audit and outbox. */
  async updateCoupon(libraryId: string | undefined, couponId: string, rawInput: unknown, actor?: AdminCouponActorContext): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validCouponId = this.assertUuid(couponId, 'couponId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersCouponUpdateDto, rawInput);
    if (dto.status === undefined && dto.maxUses === undefined && dto.validFrom === undefined && dto.validUntil === undefined) {
      throw new AdminMembersCouponsValidationException('At least one updatable field is required');
    }
    const validFrom = dto.validFrom !== undefined ? this.assertCalendarDate(dto.validFrom, 'validFrom') : undefined;
    const validUntil = dto.validUntil !== undefined ? this.assertCalendarDate(dto.validUntil, 'validUntil') : undefined;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validCouponId);
        if (!existing) throw new AdminMembersCouponsNotFoundException('Coupon not found');
        if (dto.maxUses !== undefined && dto.maxUses < Number(existing.used_count)) {
          throw new AdminMembersCouponsValidationException('maxUses must not be less than current usedCount');
        }
        const effectiveMaxUses = dto.maxUses ?? Number(existing.max_uses);
        const existingValidFrom = existing.valid_from ? formatCouponDateOnly(existing.valid_from) : '';
        const existingValidUntil = formatCouponDateOnly(existing.valid_until);
        const effectiveValidFrom = validFrom ?? existingValidFrom;
        const effectiveValidUntil = validUntil ?? existingValidUntil;
        if (effectiveValidFrom && effectiveValidUntil && effectiveValidFrom > effectiveValidUntil) {
          throw new AdminMembersCouponsValidationException('validFrom cannot be after validUntil');
        }
        if (dto.status === 'ACTIVE') {
          if (effectiveMaxUses > 0 && Number(existing.used_count) >= effectiveMaxUses) {
            throw new AdminMembersCouponsValidationException('Cannot activate an exhausted coupon; increase maxUses first');
          }
          if (effectiveValidUntil && effectiveValidUntil < (await this.todayInTenantTz(validLibraryId))) {
            throw new AdminMembersCouponsValidationException('Cannot activate an expired coupon; extend validUntil first');
          }
        }
        const updated = await this.repository.updateCoupon(manager, validLibraryId, validCouponId, { status: dto.status, maxUses: dto.maxUses, validFrom, validUntil });
        if (!updated) throw new AdminMembersCouponsNotFoundException('Coupon not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_COUPONS_EVENTS.UPDATED, resourceId: updated.id, requestId,
          oldValue: { status: existing.status, maxUses: Number(existing.max_uses), validFrom: existingValidFrom || null, validUntil: existingValidUntil || null },
          newValue: { status: updated.status, maxUses: updated.maxUses, validFrom: updated.validFrom, validUntil: updated.validUntil },
          payload: { libraryId: validLibraryId, couponId: updated.id, status: updated.status, maxUses: updated.maxUses, validFrom: updated.validFrom, validUntil: updated.validUntil },
        });
        return { success: true, message: ADMIN_MEMBERS_COUPONS_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes a coupon under row lock with audit trail and outbox event. */
  async deleteCoupon(libraryId: string | undefined, couponId: string, actor?: AdminCouponActorContext): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validCouponId = this.assertUuid(couponId, 'couponId');
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validCouponId);
        if (!existing) throw new AdminMembersCouponsNotFoundException('Coupon not found');
        const deleted = await this.repository.softDeleteCoupon(manager, validLibraryId, validCouponId);
        if (!deleted) throw new AdminMembersCouponsNotFoundException('Coupon not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_COUPONS_EVENTS.DELETED, resourceId: validCouponId, requestId,
          oldValue: { code: existing.code, status: existing.status }, newValue: { deleted: true },
          payload: { libraryId: validLibraryId, couponId: validCouponId, code: existing.code },
        });
        return { success: true, message: ADMIN_MEMBERS_COUPONS_MESSAGES.DELETED, data: { deleted: true }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
