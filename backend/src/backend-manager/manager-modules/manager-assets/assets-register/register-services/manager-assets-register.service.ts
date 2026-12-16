// RESPONSIBILITY: Service orchestrating manager branch asset register CRUD and CSV export.
// FLOW: ManagerAssetsRegisterCommandController | ManagerAssetsRegisterQueryController -> ManagerAssetsRegisterService -> DataSource | ManagerAssetsRegisterRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAssetsRegisterDatabaseUnavailableException,
  ManagerAssetsRegisterTransactionFailedException,
  ManagerAssetsRegisterValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';
import { ManagerAssetsRegisterRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  CreateManagerAssetDto,
  ManagerAssetsRegisterQueryDto,
  UpdateManagerAssetDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-assets-register.service implementation.
 */
@Injectable()
export class ManagerAssetsRegisterService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAssetsRegisterRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAssetsRegisterValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAssetsRegisterDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listAssets(
    libraryId: string | undefined,
    query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAssets(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.ASSETS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsRegisterTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listAssets(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Asset Code', 'Name', 'Category', 'Location', 'Cost', 'Vendor', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.assetCode),
          escape(r.name),
          escape(r.category),
          escape(r.locationWithinBranch ?? ''),
          String(r.purchaseCostMinor),
          escape(r.vendorName ?? ''),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.ASSETS_EXPORTED',
        data: {
          filename: `manager-assets-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsRegisterTransactionFailedException();
    }
  }

  async createAsset(
    libraryId: string | undefined,
    dto: CreateManagerAssetDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction(async (em) => {
        const resolvedBranchId =
          dto.branchId ?? (await this.repository.resolveDefaultBranchId(em, validLibraryId)) ?? undefined;
        if (!resolvedBranchId) {
          throw new ManagerAssetsRegisterValidationException('Valid branchId UUID is required');
        }
        return this.repository.createAsset(em, validLibraryId, { ...dto, branchId: resolvedBranchId });
      });
      return {
        success: true,
        message: 'MANAGER.ASSET_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsRegisterTransactionFailedException();
    }
  }

  async updateAsset(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerAssetDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateAsset(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.ASSET_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsRegisterTransactionFailedException();
    }
  }

  async deleteAsset(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.softDeleteAsset(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.ASSET_DELETED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAssetsRegisterTransactionFailedException();
    }
  }
}
