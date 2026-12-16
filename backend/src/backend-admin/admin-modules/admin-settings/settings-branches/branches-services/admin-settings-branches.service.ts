// RESPONSIBILITY: Service orchestrating branch operational settings reads & upserts.
// FLOW: AdminSettingsBranchesCommandController | AdminSettingsBranchesQueryController -> AdminSettingsBranchesService -> DataSource | AdminSettingsBranchesReadRepository | AdminSettingsBranchesWriteRepository | AdminSettingsBranchesMapper

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminSettingsBranchesListQueryDto,
  AdminSettingsBranchUpsertRequestDto,
  type AdminSettingsBranchResponseDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';
import {
  AdminSettingsBranchesDatabaseUnavailableException,
  AdminSettingsBranchesNotFoundException,
  AdminSettingsBranchesTransactionFailedException,
  AdminSettingsBranchesValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-exceptions/admin-settings-branches.exceptions.js';
import { AdminSettingsBranchesMapper } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';
import { AdminSettingsBranchesReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-read.repository.js';
import { AdminSettingsBranchesWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-settings-branches.service implementation.
 */
@Injectable()
export class AdminSettingsBranchesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsBranchesReadRepository,
    private readonly writeRepository: AdminSettingsBranchesWriteRepository,
    private readonly mapper: AdminSettingsBranchesMapper,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new AdminSettingsBranchesValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminSettingsBranchesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listBranches operation with SQL-level branch scoping and bounded pagination.
   * @returns Promise resolving to the paginated branch operational settings.
   */
  async listBranches(
    libraryId?: string,
    branchId?: string,
    query?: AdminSettingsBranchesListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;

    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminSettingsBranchesValidationException('Invalid pagination parameters');
    }

    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listByLibraryId(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.SETTINGS_BRANCHES_LISTED',
        data: items.map((i) => this.mapper.toResponseDto(i)),
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsBranchesTransactionFailedException();
    }
  }

  async upsertBranch(
    libraryId: string | undefined,
    branchId: string,
    rawInput: unknown,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.assertUuid(branchId, 'branchId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminSettingsBranchesValidationException('Invalid branch settings payload');
    }

    const dto = plainToInstance(AdminSettingsBranchUpsertRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSettingsBranchesValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const exists = await this.readRepository.branchExists(manager, validLibraryId, validBranchId);
        if (!exists) {
          throw new AdminSettingsBranchesNotFoundException();
        }
        const saved = await this.writeRepository.upsertBranchSetting(manager, {
          libraryId: validLibraryId,
          branchId: validBranchId,
          managerName: dto.managerName?.trim() || null,
          timingLabel: (dto.timingLabel ?? dto.workingHours)?.trim() || null,
          totalCapacity: dto.totalCapacity ?? null,
          status: dto.status ?? null,
          phone: (dto.supportPhone ?? dto.phone)?.trim() || null,
          email: (dto.supportEmail ?? dto.email)?.trim().toLowerCase() || null,
          address: dto.address?.trim() || null,
        });
        return {
          success: true,
          message: 'ADMIN.SETTINGS_BRANCHES_UPDATED',
          data: this.mapper.toResponseDto(saved),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminSettingsBranchesTransactionFailedException();
    }
  }
}
