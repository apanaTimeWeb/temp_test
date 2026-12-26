// RESPONSIBILITY: Read service and facade delegating assets register mutations to AdminAssetsRegisterCommandService.
// FLOW: controllers -> AdminAssetsRegisterService -> DataSource | Repository | CommandService

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_ASSETS_REGISTER_MESSAGES,
  ADMIN_ASSETS_REGISTER_UUID_RE,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterDatabaseUnavailableException,
  AdminAssetsRegisterNotFoundException,
  AdminAssetsRegisterTransactionFailedException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';
import {
  AdminAssetsRegisterCommandService,
  type AdminAssetActorMeta,
  type AssetServiceGuards,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register-command.service.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

/** Thin read service + command facade for admin-assets-register. */
@Injectable()
export class AdminAssetsRegisterService {
  private readonly logger = new Logger(AdminAssetsRegisterService.name);
  private readonly commandService: AdminAssetsRegisterCommandService;
  private readonly guards: AssetServiceGuards;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAssetsRegisterRepository,
    @Optional() commandService?: AdminAssetsRegisterCommandService,
  ) {
    this.commandService = commandService ?? new AdminAssetsRegisterCommandService(dataSource, repository);
    this.guards = {
      assertUuid: (v, f) => this.assertUuid(v, f),
      assertDb: () => this.assertDb(),
      handleDbError: (e, m) => this.handleDbError(e, m),
    };
  }

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_ASSETS_REGISTER_UUID_RE.test(t)) {
      throw new AdminAssetsRegisterValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminAssetsRegisterDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private handleDbError(err: unknown, conflictMsg: string): never {
    if (err instanceof HttpException) throw err;
    const e = err as { code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    if (code === '23505') throw new AdminAssetsRegisterConflictException(conflictMsg);
    if (code === '22P02' || code === '22001' || code === '22003' || code === '23503') {
      throw new AdminAssetsRegisterValidationException('Invalid input value or reference');
    }
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`ASSETS_REGISTER_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    throw new AdminAssetsRegisterTransactionFailedException();
  }

  async listAssets(
    libraryId?: string,
    branchId?: string,
    category?: AdminAssetCategory,
    status?: AdminAssetStatus,
    amcStatus?: AdminAssetAmcStatus,
    page = 1,
    limit = 50,
    search?: string,
  ): Promise<ApiSuccess<AdminAssetDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safePage = Number.isSafeInteger(Number(page)) && Number(page) >= 1 ? Number(page) : 1;
    const safeLimit = Number.isSafeInteger(Number(limit)) ? Math.min(100, Math.max(1, Number(limit))) : 50;
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listAssets(ds.manager, {
        libraryId: validLibraryId,
        branchId: validBranchId,
        category,
        status,
        amcStatus,
        page: safePage,
        limit: safeLimit,
        search: search?.trim() || undefined,
      });
      return {
        success: true,
        message: ADMIN_ASSETS_REGISTER_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.handleDbError(err, 'Conflict while listing assets');
    }
  }

  async getKpis(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminAssetsRegisterKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const kpis = await this.repository.getKpis(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: ADMIN_ASSETS_REGISTER_MESSAGES.KPIS_RETRIEVED, data: kpis, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.handleDbError(err, 'Conflict while retrieving KPIs');
    }
  }

  async getAssetById(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const asset = await this.repository.getById(ds.manager, validLibraryId, validId, validBranchId);
      if (!asset) throw new AdminAssetsRegisterNotFoundException();
      return { success: true, message: ADMIN_ASSETS_REGISTER_MESSAGES.RETRIEVED, data: asset, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.handleDbError(err, 'Conflict while retrieving asset');
    }
  }

  createAsset(libraryId: string | undefined, rawInput: unknown, actor?: AdminAssetActorMeta): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.commandService.createAsset(this.guards, libraryId, rawInput, actor);
  }

  updateAsset(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminAssetActorMeta): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.commandService.updateAsset(this.guards, libraryId, id, rawInput, branchId, actor);
  }

  updateAmc(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminAssetActorMeta): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.commandService.updateAmc(this.guards, libraryId, id, rawInput, branchId, actor);
  }

  deleteAsset(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminAssetActorMeta): Promise<ApiSuccess<{ id: string }>> {
    return this.commandService.deleteAsset(this.guards, libraryId, id, branchId, actor);
  }
}
