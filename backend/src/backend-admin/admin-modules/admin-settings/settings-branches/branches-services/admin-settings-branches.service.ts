// RESPONSIBILITY: Service orchestrating branch operational settings reads, upserts, audit logs, and outbox events.
// FLOW: controllers -> AdminSettingsBranchesService -> read/write repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_SETTINGS_BRANCHES_EVENTS } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches-events.constants.js';
import {
  ADMIN_SETTINGS_BRANCHES_MESSAGES,
  BRANCH_EMAIL_RE,
  BRANCH_UUID_RE,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import {
  AdminSettingsBranchesListQueryDto,
  AdminSettingsBranchUpsertRequestDto,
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
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsBranchesReadRepository,
    private readonly writeRepository: AdminSettingsBranchesWriteRepository,
    private readonly mapper: AdminSettingsBranchesMapper,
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
    if (code === '23505') throw new AdminSettingsBranchesConflictException('Branch settings conflict');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminSettingsBranchesValidationException('Invalid branch settings reference or constraint');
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
    const normalizedEmail = (dto.supportEmail ?? dto.email)?.trim().toLowerCase() || null;
    if (normalizedEmail && !BRANCH_EMAIL_RE.test(normalizedEmail)) {
      throw new AdminSettingsBranchesValidationException('Invalid support email format', [{ field: 'email', message: 'Invalid email format' }]);
    }

    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.readRepository.branchExists(manager, validLibraryId, validBranchId))) {
          throw new AdminSettingsBranchesNotFoundException('Branch not found');
        }
        const saved = await this.writeRepository.upsertBranchSetting(manager, {
          libraryId: validLibraryId, branchId: validBranchId,
          managerName: dto.managerName?.trim() || null,
          timingLabel: (dto.timingLabel ?? dto.workingHours)?.trim() || null,
          totalCapacity: dto.totalCapacity ?? null,
          status: dto.status ?? null,
          phone: (dto.supportPhone ?? dto.phone)?.trim() || null,
          email: normalizedEmail,
          address: dto.address?.trim() || null,
        });
        await this.writeRepository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId, actorRole, operation: ADMIN_SETTINGS_BRANCHES_EVENTS.UPDATED,
          resourceId: saved.id, requestId, oldValue: null,
          newValue: { branchId: validBranchId, status: saved.status, totalCapacity: saved.totalCapacity },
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
