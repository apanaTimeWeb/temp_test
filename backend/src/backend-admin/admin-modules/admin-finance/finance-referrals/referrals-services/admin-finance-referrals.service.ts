// RESPONSIBILITY: Service orchestrating referral bonus tracking & voucher payouts with auth, validation, audit & outbox.
// FLOW: controllers -> AdminFinanceReferralsService -> DataSource | AdminFinanceReferralsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_FINANCE_REFERRALS_DEFAULT_CURRENCY,
  ADMIN_FINANCE_REFERRALS_DEFAULT_PAGE_LIMIT,
  ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION,
  ADMIN_FINANCE_REFERRALS_EVENTS,
  ADMIN_FINANCE_REFERRALS_MESSAGES,
  ADMIN_FINANCE_REFERRALS_UUID_REGEX,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import {
  AdminFinanceReferralCreateDto,
  AdminFinanceReferralVoucherCreateDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-dto/admin-finance-referrals.dto.js';
import {
  AdminFinanceReferralsConflictException,
  AdminFinanceReferralsDatabaseUnavailableException,
  AdminFinanceReferralsNotFoundException,
  AdminFinanceReferralsTransactionFailedException,
  AdminFinanceReferralsUnauthorizedException,
  AdminFinanceReferralsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';
import { isValidReferralCalendarDate } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals.mapper.js';
import { AdminFinanceReferralsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import type { ReferralActorContext } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-types/admin-finance-referrals.types.js';

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

@Injectable()
export class AdminFinanceReferralsService {
  private readonly logger = new Logger(AdminFinanceReferralsService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceReferralsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_FINANCE_REFERRALS_UUID_REGEX.test(t)) {
      throw new AdminFinanceReferralsValidationException(`Valid ${field} UUID is required`, [{ field, message: `${field} must be a valid UUID` }]);
    }
    return t;
  }

  private assertActor(actor?: ReferralActorContext | string): { actorId: string; actorRole: string } {
    const rawId = typeof actor === 'string' ? actor : actor?.actorId;
    const actorId = rawId?.trim().toLowerCase();
    if (!actorId || !ADMIN_FINANCE_REFERRALS_UUID_REGEX.test(actorId)) {
      throw new AdminFinanceReferralsUnauthorizedException('Verified actor identity is required');
    }
    const actorRole = typeof actor === 'string' ? 'ADMIN' : actor?.actorRole?.trim() || 'ADMIN';
    return { actorId, actorRole };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceReferralsDatabaseUnavailableException();
    return this.dataSource;
  }

  private assertIsoDate(raw: string | undefined, field: 'dateFrom' | 'dateTo'): string | undefined {
    const trimmed = raw?.trim();
    if (!trimmed) return undefined;
    if (!isValidReferralCalendarDate(trimmed)) {
      throw new AdminFinanceReferralsValidationException(`${field} must be a valid YYYY-MM-DD calendar date`, [{ field, message: `${field} must be a valid YYYY-MM-DD calendar date` }]);
    }
    return trimmed;
  }

  private rethrowMappedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = getPgErrorCode(err);
    const errName = err instanceof Error ? err.name : 'UnknownError';
    if (code === '23505') throw new AdminFinanceReferralsConflictException('Referral conflict detected');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '22007' || code === '22008' || code === '23503') {
      throw new AdminFinanceReferralsValidationException('Invalid input value for referral operation');
    }
    this.logger.error(`REFERRALS_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    throw new AdminFinanceReferralsTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    manager: EntityManager,
    params: {
      libraryId: string;
      actorId: string;
      actorRole: string;
      operation: string;
      resourceId: string;
      requestId: string;
      oldValue: Record<string, unknown> | null;
      newValue: Record<string, unknown> | null;
    },
  ): Promise<void> {
    await this.repository.recordAuditLog(manager, params);
    await this.repository.recordOutboxEvent(manager, {
      eventType: params.operation,
      aggregateId: params.resourceId,
      payload: { schemaVersion: ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION, libraryId: params.libraryId, actorId: params.actorId, requestId: params.requestId, resourceId: params.resourceId, oldValue: params.oldValue, newValue: params.newValue },
    });
  }

  async listReferrals(
    libraryId?: string,
    branchId?: string,
    page?: number,
    limit?: number,
    dateFrom?: string,
    dateTo?: string,
    search?: string,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), limit: limit ?? ADMIN_FINANCE_REFERRALS_DEFAULT_PAGE_LIMIT });
    const safeDateFrom = this.assertIsoDate(dateFrom, 'dateFrom');
    const safeDateTo = this.assertIsoDate(dateTo, 'dateTo');
    if (safeDateFrom && safeDateTo && safeDateFrom > safeDateTo) {
      throw new AdminFinanceReferralsValidationException('dateFrom must be before or equal to dateTo', [{ field: 'dateFrom', message: 'dateFrom must be before or equal to dateTo' }]);
    }
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, validLibraryId, validBranchId, safePage, safeLimit, safeDateFrom, safeDateTo, search?.trim() || undefined);
      return { success: true, message: ADMIN_FINANCE_REFERRALS_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async listReferralVouchers(
    libraryId: string | undefined,
    referralId: string,
    branchId?: string,
  ): Promise<ApiSuccess<AdminFinanceReferralVoucherDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validReferralId = this.assertUuid(referralId, 'referralId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const referral = await this.repository.findReferralBalance(ds.manager, validLibraryId, validReferralId, validBranchId);
      if (!referral) throw new AdminFinanceReferralsNotFoundException('Referral account not found');
      const items = await this.repository.listVouchersByReferralId(ds.manager, validLibraryId, validReferralId, validBranchId);
      return { success: true, message: ADMIN_FINANCE_REFERRALS_MESSAGES.VOUCHERS_LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async createReferral(
    libraryId: string | undefined,
    rawInput: unknown,
    trustedActor?: ReferralActorContext | string,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const verifiedActor = this.assertActor(trustedActor);
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceReferralsValidationException('Invalid referral payload');
    const dto = plainToInstance(AdminFinanceReferralCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminFinanceReferralsValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }

    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const branchId = dto.branchId.toLowerCase();
        const referrerMemberId = dto.referrerMemberId.toLowerCase();
        const existing = await this.repository.findActiveReferralForMember(manager, validLibraryId, branchId, referrerMemberId);
        if (existing) {
          throw new AdminFinanceReferralsConflictException('Active referral account already exists for this member in this branch');
        }
        const seenNames = new Set<string>();
        const referredMemberNames: string[] = [];
        for (const raw of dto.referredMemberNames ?? []) {
          const name = raw.trim();
          if (!name) continue;
          const key = name.toLowerCase();
          if (seenNames.has(key)) throw new AdminFinanceReferralsValidationException('Duplicate entries in referredMemberNames are not allowed', [{ field: 'referredMemberNames', message: 'Duplicate referred member name' }]);
          seenNames.add(key);
          referredMemberNames.push(name);
        }
        const created = await this.repository.createReferral(manager, {
          libraryId: validLibraryId,
          branchId,
          referrerMemberId,
          referredMemberNames,
          bonusEarnedMinor: dto.bonusEarnedMinor,
          currency: dto.currency ?? ADMIN_FINANCE_REFERRALS_DEFAULT_CURRENCY,
        });
        if (!created) throw new AdminFinanceReferralsNotFoundException('Referrer member not found for this branch');
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_REFERRALS_EVENTS.CREATED, resourceId: created.id, requestId, oldValue: null, newValue: { branchId: created.branchId, referrerMemberId: created.referrerMemberId, bonusEarnedMinor: created.bonusEarnedMinor, currency: created.currency } });
        return { success: true, message: ADMIN_FINANCE_REFERRALS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async issueVoucher(
    libraryId: string | undefined,
    referralId: string,
    rawInput: unknown,
    branchId?: string,
    trustedActor?: ReferralActorContext | string,
  ): Promise<ApiSuccess<AdminFinanceReferralVoucherDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validReferralId = this.assertUuid(referralId, 'referralId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const verifiedActor = this.assertActor(trustedActor);
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceReferralsValidationException('Invalid voucher payload');
    const dto = plainToInstance(AdminFinanceReferralVoucherCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminFinanceReferralsValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }

    const mode = dto.mode ?? 'FEE_ADJUSTMENT';
    const utrReference = dto.utrReference?.trim() || null;
    if (mode === 'CASH_UPI' && !utrReference) {
      throw new AdminFinanceReferralsValidationException('utrReference is required for CASH_UPI vouchers', [{ field: 'utrReference', message: 'UTR reference is required' }]);
    }
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const before = await this.repository.findReferralBalance(manager, validLibraryId, validReferralId, validBranchId);
        const voucher = await this.repository.issueVoucher(manager, validLibraryId, validReferralId, { amountMinor: dto.amountMinor, mode, utrReference, authorizedBy: verifiedActor.actorId, notes: dto.notes?.trim() || null, studentUpi: dto.studentUpi?.trim() || null, subChannel: dto.subChannel?.trim() || null, invoiceCreditNote: dto.invoiceCreditNote?.trim() || null }, validBranchId);
        if (!voucher) {
          if (!before) throw new AdminFinanceReferralsNotFoundException('Referral account not found');
          throw new AdminFinanceReferralsConflictException('Insufficient referral balance');
        }
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_REFERRALS_EVENTS.VOUCHER_ISSUED, resourceId: voucher.id, requestId, oldValue: before ? { balanceMinor: before.balanceMinor } : null, newValue: { referralId: voucher.referralId, branchId: voucher.branchId, amountMinor: voucher.amountMinor, currency: voucher.currency, mode: voucher.mode, utrReference: voucher.utrReference } });
        return { success: true, message: ADMIN_FINANCE_REFERRALS_MESSAGES.VOUCHER_ISSUED, data: voucher, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  /** Soft-deletes an unredeemed referral under FOR UPDATE lock with balanced ledger reversal & points decrement (AD-U22-B17). */
  async deleteReferral(
    libraryId: string | undefined,
    referralId: string,
    branchId?: string,
    trustedActor?: ReferralActorContext | string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean; reversedBonusMinor: string }>> {
    const [validLibraryId, validReferralId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(referralId, 'referralId')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const verifiedActor = this.assertActor(trustedActor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.lockReferralForDelete(manager, validLibraryId, validReferralId, validBranchId);
        if (!existing) throw new AdminFinanceReferralsNotFoundException('Referral account not found');
        if (BigInt(existing.redeemedMinor || '0') > 0n || existing.hasVouchers) {
          throw new AdminFinanceReferralsConflictException('Cannot delete a referral that has redeemed bonus or issued vouchers');
        }
        const deleted = await this.repository.softDeleteReferral(manager, {
          libraryId: validLibraryId, referralId: validReferralId, referrerMemberId: existing.referrerMemberId,
          bonusEarnedMinor: existing.bonusEarnedMinor, currency: existing.currency, branchId: existing.branchId,
        });
        if (!deleted) throw new AdminFinanceReferralsConflictException('Referral could not be deleted due to concurrent redemption');
        await this.writeAuditAndOutbox(manager, {
          libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_REFERRALS_EVENTS.DELETED, resourceId: validReferralId, requestId,
          oldValue: { branchId: existing.branchId, referrerMemberId: existing.referrerMemberId, bonusEarnedMinor: existing.bonusEarnedMinor, balanceMinor: existing.balanceMinor, currency: existing.currency },
          newValue: { deleted: true, reversedBonusMinor: existing.bonusEarnedMinor },
        });
        return { success: true, message: ADMIN_FINANCE_REFERRALS_MESSAGES.DELETED, data: { id: validReferralId, deleted: true, reversedBonusMinor: existing.bonusEarnedMinor }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }
}
