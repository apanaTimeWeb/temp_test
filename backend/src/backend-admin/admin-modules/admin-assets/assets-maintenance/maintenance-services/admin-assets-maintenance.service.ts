// RESPONSIBILITY: Read-only service enforcing tenant UUID checks, pagination ceilings, and ApiSuccess envelopes.
// FLOW: AdminAssetsMaintenanceQueryController -> AdminAssetsMaintenanceService -> AdminAssetsMaintenanceReadRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_ASSETS_MAINTENANCE_MESSAGES,
  ADMIN_ASSETS_MAINTENANCE_UUID_RE,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';
import {
  AdminAssetsMaintenanceDatabaseUnavailableException,
  AdminAssetsMaintenanceQueryFailedException,
  AdminAssetsMaintenanceValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-exceptions/admin-assets-maintenance.exceptions.js';
import { AdminAssetsMaintenanceReadRepository } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-repositories/admin-assets-maintenance-read.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAssetMaintenanceKpisDomain,
  AdminAssetMaintenanceLogDomain,
  AdminMaintenancePriority,
  AdminMaintenanceStatus,
  AdminMaintenanceType,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-domain/admin-assets-maintenance.domain.js';

/** Read-only service for viewing branch maintenance tickets across the tenant. */
@Injectable()
export class AdminAssetsMaintenanceService {
  private readonly logger = new Logger(AdminAssetsMaintenanceService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAssetsMaintenanceReadRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !ADMIN_ASSETS_MAINTENANCE_UUID_RE.test(trimmed)) {
      throw new AdminAssetsMaintenanceValidationException(`Valid ${field} UUID is required`, [
        { field, message: `Valid ${field} UUID is required` },
      ]);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminAssetsMaintenanceDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private handleDbError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const e = err as { code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    if (code === '22P02' || code === '22001' || code === '22003') {
      throw new AdminAssetsMaintenanceValidationException('Invalid filter parameter value');
    }
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`ASSETS_MAINTENANCE_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    throw new AdminAssetsMaintenanceQueryFailedException();
  }

  async listLogs(
    libraryId?: string,
    branchId?: string,
    status?: AdminMaintenanceStatus,
    priority?: AdminMaintenancePriority,
    maintenanceType?: AdminMaintenanceType,
    search?: string,
    page = 1,
    limit = 50,
  ): Promise<ApiSuccess<AdminAssetMaintenanceLogDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safePage = Number.isSafeInteger(Number(page)) && Number(page) >= 1 ? Number(page) : 1;
    const safeLimit = Number.isSafeInteger(Number(limit)) ? Math.min(100, Math.max(1, Number(limit))) : 50;
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listLogs(ds.manager, {
        libraryId: validLibraryId,
        branchId: validBranchId,
        status,
        priority,
        maintenanceType,
        search: search?.trim() || undefined,
        page: safePage,
        limit: safeLimit,
      });
      return {
        success: true,
        message: ADMIN_ASSETS_MAINTENANCE_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.handleDbError(err);
    }
  }

  async getKpis(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<AdminAssetMaintenanceKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const kpis = await this.repository.getKpis(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: ADMIN_ASSETS_MAINTENANCE_MESSAGES.KPIS_RETRIEVED,
        data: kpis,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.handleDbError(err);
    }
  }
}
