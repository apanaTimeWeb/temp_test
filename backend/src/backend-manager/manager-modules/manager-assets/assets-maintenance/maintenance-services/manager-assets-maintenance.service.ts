// RESPONSIBILITY: Service orchestrating manager asset maintenance logs and CSV export.
// FLOW: ManagerAssetsMaintenanceCommandController | ManagerAssetsMaintenanceQueryController -> ManagerAssetsMaintenanceService -> DataSource | ManagerAssetsMaintenanceRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAssetsMaintenanceDatabaseUnavailableException,
  ManagerAssetsMaintenanceTransactionFailedException,
  ManagerAssetsMaintenanceValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';
import { ManagerAssetsMaintenanceRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type {
  CreateManagerAssetMaintenanceDto,
  ManagerAssetsMaintenanceQueryDto,
  UpdateManagerAssetMaintenanceStatusDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-assets-maintenance.service implementation.
 */
@Injectable()
export class ManagerAssetsMaintenanceService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAssetsMaintenanceRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAssetsMaintenanceValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAssetsMaintenanceDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listLogs(
    libraryId: string | undefined,
    query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listLogs(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.ASSET_MAINTENANCE_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsMaintenanceTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listLogs(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Asset Code', 'Asset Name', 'Issue', 'Reported Date', 'Vendor', 'Cost', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.assetCode),
          escape(r.assetName),
          escape(r.issue),
          escape(r.reportedDate),
          escape(r.vendorName ?? ''),
          String(r.costMinor),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.ASSET_MAINTENANCE_EXPORTED',
        data: {
          filename: `manager-asset-maintenance-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsMaintenanceTransactionFailedException();
    }
  }

  async createLog(
    libraryId: string | undefined,
    dto: CreateManagerAssetMaintenanceDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createLog(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.ASSET_MAINTENANCE_LOGGED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsMaintenanceTransactionFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerAssetMaintenanceStatusDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateStatus(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.ASSET_MAINTENANCE_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsMaintenanceTransactionFailedException();
    }
  }

  async listAssetOptions(
    libraryId: string | undefined,
    branchId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; category: string; locationWithinBranch: string | null; status: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAssetOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.ASSET_OPTIONS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsMaintenanceTransactionFailedException();
    }
  }

  async deleteLog(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.softDeleteLog(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.ASSET_MAINTENANCE_DELETED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsMaintenanceTransactionFailedException();
    }
  }
}
