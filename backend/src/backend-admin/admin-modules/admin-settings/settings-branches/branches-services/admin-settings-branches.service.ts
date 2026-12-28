// RESPONSIBILITY: Service orchestrating branch operational settings reads, upserts, audit logs, and outbox events.
// FLOW: controllers -> AdminSettingsBranchesService -> read/write repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_SETTINGS_BRANCHES_EVENTS } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches-events.constants.js';
import {
  ADMIN_SETTINGS_BRANCHES_MESSAGES,
  BRANCH_CODE_RE,
  BRANCH_EMAIL_RE,
  BRANCH_UUID_RE,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import {
  AdminSettingsBranchCreateRequestDto,
  AdminSettingsBranchesListQueryDto,
  AdminSettingsBranchUpsertRequestDto,
  type AdminSettingsBranchManagerOptionDto,
  type AdminSettingsBranchQuotaResponseDto,
  type AdminSettingsBranchResponseDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';
import {
  AdminSettingsBranchesConflictException,
  AdminSettingsBranchesDatabaseUnavailableException,
  AdminSettingsBranchesNotFoundException,
  AdminSettingsBranchesTransactionFailedException,
  AdminSettingsBranchesUnauthorizedException,
  AdminSettingsBranchesValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-exceptions/admin-settings-branches.exceptions.js';
import { AdminSettingsBranchesMapper } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';
import { AdminSettingsBranchesReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-read.repository.js';
import { AdminSettingsBranchesWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { BranchSettingActorContext } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-types/admin-settings-branches.types.js';

@Injectable()
export class AdminSettingsBranchesService {
  private readonly logger = new Logger(AdminSettingsBranchesService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsBranchesReadRepository,
    private readonly writeRepository: AdminSettingsBranchesWriteRepository,
    private readonly mapper: AdminSettingsBranchesMapper,
    @Optional() private readonly quotaPolicy: CoreQuotaPolicyService = new CoreQuotaPolicyService(),
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim().toLowerCase();
    if (!trimmed || !BRANCH_UUID_RE.test(trimmed)) {
      throw new AdminSettingsBranchesValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return trimmed;
  }

  private assertActor(actor?: BranchSettingActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !BRANCH_UUID_RE.test(actorId)) throw new AdminSettingsBranchesUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSettingsBranchesDatabaseUnavailableException();
    return this.dataSource;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    const constraint = typeof (rec as { constraint?: unknown }).constraint === 'string'
      ? String((rec as { constraint?: unknown }).constraint)
      : typeof (rec.driverError as { constraint?: unknown } | undefined)?.constraint === 'string'
        ? String((rec.driverError as { constraint?: unknown }).constraint)
        : '';
    if (code === '23505') {
      throw new AdminSettingsBranchesConflictException(
        constraint.includes('code') ? 'Branch code already exists. Please choose a different code.' : 'Branch settings conflict',
      );
    }
    if (code === '42704') throw new AdminSettingsBranchesDatabaseUnavailableException();
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminSettingsBranchesValidationException('Invalid branch settings reference or constraint');
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`SETTINGS_BRANCHES_DB_ERROR code=${code || 'NONE'} name=${errName}`);
    throw new AdminSettingsBranchesTransactionFailedException();
  }

  /** Lists paginated branch operational settings scoped to tenant and optional branch. */
  async listBranches(libraryId?: string, branchId?: string, query?: AdminSettingsBranchesListQueryDto): Promise<ApiSuccess<AdminSettingsBranchResponseDto[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({ ...(query?.page !== undefined ? { page: query.page } : {}), ...(query?.limit !== undefined ? { limit: query.limit } : {}) }));
    } catch {
      throw new AdminSettingsBranchesValidationException('Invalid pagination parameters');
    }
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listByLibraryId(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true, message: ADMIN_SETTINGS_BRANCHES_MESSAGES.LISTED,
        data: items.map((i) => this.mapper.toResponseDto(i)), meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(), statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists active staff accounts eligible for branch manager assignment scoped strictly to tenant. */
  async listManagerOptions(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminSettingsBranchManagerOptionDto[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listManagerOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: ADMIN_SETTINGS_BRANCHES_MESSAGES.MANAGER_OPTIONS_LOADED,
        data: items,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Returns the library's live branch count and active SaaS plan branch_limit quota. */
  async getBranchQuota(libraryId?: string): Promise<ApiSuccess<AdminSettingsBranchQuotaResponseDto>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const q = await this.quotaPolicy.assertCanCreate({
        executor: ds.manager,
        libraryId: validLibraryId,
        resource: 'BRANCHES',
        delta: 1,
        enforceBlock: false,
      });
      const hasActiveSubscription = Boolean(q.hasActiveSubscription);
      const standingUpper = String(q.subscriptionStatus ?? '').trim().toUpperCase();
      const subscriptionBlocked =
        !hasActiveSubscription ||
        standingUpper === 'RESTRICTED_STARTER' ||
        standingUpper === 'SUSPENDED' ||
        standingUpper === 'EXPIRED';
      return {
        success: true,
        message: ADMIN_SETTINGS_BRANCHES_MESSAGES.QUOTA_LOADED,
        data: {
          used: q.used,
          limit: q.limit,
          remaining: q.remaining,
          isUnlimited: q.isUnlimited,
          isExceeded: q.isExceeded,
          subscriptionStatus: q.subscriptionStatus,
          hasActiveSubscription,
          subscriptionBlocked,
          planName: q.planName,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a new branch atomically under the tenant's SaaS branch_limit quota with advisory lock, audit log, and outbox event. */
  async createBranch(libraryId: string | undefined, rawInput: unknown, actor?: BranchSettingActorContext): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSettingsBranchesValidationException('Invalid branch payload');

    const dto = plainToInstance(AdminSettingsBranchCreateRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminSettingsBranchesValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }

    const name = dto.name.trim();
    const city = dto.city.trim();
    if (!name) throw new AdminSettingsBranchesValidationException('Branch name is required', [{ field: 'name', message: 'Branch name is required' }]);
    if (!city) throw new AdminSettingsBranchesValidationException('City is required', [{ field: 'city', message: 'City is required' }]);

    const rawCode = dto.code?.trim().toUpperCase();
    const code = rawCode ? rawCode : `BR-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    if (!BRANCH_CODE_RE.test(code)) {
      throw new AdminSettingsBranchesValidationException(
        'Branch code must be 2–30 characters (letters, numbers, hyphen, underscore)',
        [{ field: 'code', message: 'Branch code must be 2–30 characters (letters, numbers, hyphen, underscore)' }],
      );
    }

    const rawEmail = dto.supportEmail !== undefined ? dto.supportEmail : dto.email;
    const normalizedEmail = rawEmail !== undefined ? (rawEmail.trim().toLowerCase() || null) : null;
    if (normalizedEmail && !BRANCH_EMAIL_RE.test(normalizedEmail)) {
      throw new AdminSettingsBranchesValidationException('Invalid support email format', [{ field: 'email', message: 'Invalid email format' }]);
    }
    if (dto.supportEmail !== undefined && dto.email !== undefined && dto.supportEmail.trim().toLowerCase() !== dto.email.trim().toLowerCase()) {
      throw new AdminSettingsBranchesValidationException('Conflicting email and supportEmail values', [{ field: 'email', message: 'Conflicting email and supportEmail values' }]);
    }

    const rawPhone = dto.supportPhone !== undefined ? dto.supportPhone : dto.phone;
    const normalizedPhone = rawPhone !== undefined ? (rawPhone.trim() || null) : null;
    const rawTiming = dto.timingLabel !== undefined ? dto.timingLabel : dto.workingHours;
    const normalizedTiming = rawTiming !== undefined ? (rawTiming.trim() || null) : null;
    const normalizedManager = dto.managerName !== undefined ? (dto.managerName.trim() || null) : null;
    const normalizedAddress = dto.address !== undefined ? (dto.address.trim() || null) : null;
    const totalCapacity = dto.totalCapacity ?? 0;
    const lockerCapacity = dto.lockerCapacity ?? 0;
    const status = dto.status ?? 'ACTIVE';

    const requestId = randomUUID();
    const newBranchId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const quota = await this.quotaPolicy.assertCanCreate({
          executor: manager,
          libraryId: validLibraryId,
          resource: 'BRANCHES',
          delta: 1,
          enforceBlock: true,
        });
        const created = await this.writeRepository.createBranch(manager, {
          libraryId: validLibraryId,
          branchId: newBranchId,
          name,
          code,
          city,
          address: normalizedAddress,
          phone: normalizedPhone,
          email: normalizedEmail,
          managerName: normalizedManager,
          timingLabel: normalizedTiming,
          totalCapacity,
          lockerCapacity,
          status,
        });
        await this.writeRepository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId, actorRole, operation: ADMIN_SETTINGS_BRANCHES_EVENTS.CREATED,
          resourceId: created.id, requestId,
          oldValue: null,
          newValue: {
            branchId: created.branchId, name: created.name, code: created.code, city: created.city,
            status: created.status, totalCapacity: created.totalCapacity,
            quotaUsedAfter: quota.used + 1, quotaLimit: quota.limit,
          },
        });
        await this.writeRepository.writeOutboxEvent(manager, {
          eventType: ADMIN_SETTINGS_BRANCHES_EVENTS.CREATED, aggregateId: created.id,
          payload: { libraryId: validLibraryId, branchId: created.branchId, code: created.code, status: created.status },
        });
        return {
          success: true,
          message: ADMIN_SETTINGS_BRANCHES_MESSAGES.CREATED,
          data: this.mapper.toResponseDto(created),
          requestId,
          statusCode: HttpStatus.CREATED,
        };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Upserts branch operational settings atomically with actor check, audit trail, and outbox event. */
  async upsertBranch(libraryId: string | undefined, branchId: string, rawInput: unknown, actor?: BranchSettingActorContext): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.assertUuid(branchId, 'branchId');
    const { actorId, actorRole } = this.assertActor(actor);
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSettingsBranchesValidationException('Invalid branch settings payload');

    const dto = plainToInstance(AdminSettingsBranchUpsertRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminSettingsBranchesValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }
    const rawEmail = dto.supportEmail !== undefined ? dto.supportEmail : dto.email;
    const normalizedEmail = rawEmail !== undefined ? (rawEmail.trim().toLowerCase() || null) : undefined;
    if (normalizedEmail && !BRANCH_EMAIL_RE.test(normalizedEmail)) {
      throw new AdminSettingsBranchesValidationException('Invalid support email format', [{ field: 'email', message: 'Invalid email format' }]);
    }
    if (dto.supportEmail !== undefined && dto.email !== undefined && dto.supportEmail.trim().toLowerCase() !== dto.email.trim().toLowerCase()) {
      throw new AdminSettingsBranchesValidationException('Conflicting email and supportEmail values', [{ field: 'email', message: 'Conflicting email and supportEmail values' }]);
    }
    const rawPhone = dto.supportPhone !== undefined ? dto.supportPhone : dto.phone;
    const normalizedPhone = rawPhone !== undefined ? (rawPhone.trim() || null) : undefined;
    const rawTiming = dto.timingLabel !== undefined ? dto.timingLabel : dto.workingHours;
    const normalizedTiming = rawTiming !== undefined ? (rawTiming.trim() || null) : undefined;
    const normalizedManager = dto.managerName !== undefined ? (dto.managerName.trim() || null) : undefined;
    const normalizedAddress = dto.address !== undefined ? (dto.address.trim() || null) : undefined;
    const hasAnyField =
      normalizedManager !== undefined || normalizedTiming !== undefined || dto.totalCapacity !== undefined ||
      dto.lockerCapacity !== undefined ||
      dto.status !== undefined || normalizedPhone !== undefined || normalizedEmail !== undefined || normalizedAddress !== undefined;
    if (!hasAnyField) {
      throw new AdminSettingsBranchesValidationException('At least one field is required to update branch settings');
    }

    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.readRepository.branchExists(manager, validLibraryId, validBranchId))) {
          throw new AdminSettingsBranchesNotFoundException('Branch not found');
        }
        const prev = await this.readRepository.findSettingsForUpdate(manager, validLibraryId, validBranchId);
        const saved = await this.writeRepository.upsertBranchSetting(manager, {
          libraryId: validLibraryId, branchId: validBranchId,
          managerName: normalizedManager,
          timingLabel: normalizedTiming,
          totalCapacity: dto.totalCapacity ?? null,
          lockerCapacity: dto.lockerCapacity ?? null,
          status: dto.status ?? null,
          phone: normalizedPhone,
          email: normalizedEmail,
          address: normalizedAddress,
        });
        await this.writeRepository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId, actorRole, operation: ADMIN_SETTINGS_BRANCHES_EVENTS.UPDATED,
          resourceId: saved.id, requestId,
          oldValue: prev ? { status: prev.status ?? null, totalCapacity: Number(prev.total_capacity ?? 0), lockerCapacity: Number(prev.locker_capacity ?? 0), managerName: prev.manager_name ?? null, timingLabel: prev.timing_label ?? null } : null,
          newValue: { branchId: validBranchId, status: saved.status, totalCapacity: saved.totalCapacity, lockerCapacity: saved.lockerCapacity ?? 0, managerName: saved.managerName, timingLabel: saved.timingLabel },
        });
        await this.writeRepository.writeOutboxEvent(manager, {
          eventType: ADMIN_SETTINGS_BRANCHES_EVENTS.UPDATED, aggregateId: saved.id,
          payload: { libraryId: validLibraryId, branchId: validBranchId, settingsId: saved.id, status: saved.status },
        });
        return { success: true, message: ADMIN_SETTINGS_BRANCHES_MESSAGES.UPDATED, data: this.mapper.toResponseDto(saved), requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
