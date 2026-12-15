// RESPONSIBILITY: Service orchestrating assets register CRUD, AMC tracking, and KPI summary.
// FLOW: AdminAssetsRegisterCommandController | AdminAssetsRegisterQueryController -> AdminAssetsRegisterService -> DataSource | AdminAssetsRegisterRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  AdminAssetsRegisterCreateDto,
  AdminAssetsRegisterUpdateAmcDto,
  AdminAssetsRegisterUpdateDto,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register.dto.js';
import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterDatabaseUnavailableException,
  AdminAssetsRegisterTransactionFailedException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-assets-register.service implementation.
 */
@Injectable()
export class AdminAssetsRegisterService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAssetsRegisterRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminAssetsRegisterValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminAssetsRegisterDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listAssets(
    libraryId?: string,
    branchId?: string,
    category?: string,
    status?: string,
    amcStatus?: string,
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
      const { items, total } = await this.repository.listAssets(
        ds.manager,
        validLibraryId,
        validBranchId,
        category?.trim() || undefined,
        status?.trim() || undefined,
        amcStatus?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.ASSETS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }

  /**
   * @description Executes getKpis operation.
   * @returns Promise resolving to the operation result.
   */
  async getKpis(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminAssetsRegisterKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const kpis = await this.repository.getKpis(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.ASSETS_KPIS_RETRIEVED', data: kpis, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }

  /**
   * @description Executes getAssetById operation.
   * @returns Promise resolving to the operation result.
   */
  async getAssetById(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const asset = await this.repository.getById(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.ASSET_RETRIEVED', data: asset, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }

  /**
   * @description Executes createAsset operation.
   * @returns Promise resolving to the operation result.
   */
  async createAsset(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminAssetsRegisterValidationException('Invalid asset payload');
    }
    const dto = plainToInstance(AdminAssetsRegisterCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAssetsRegisterValidationException('Validation failed');

    const assetCode = dto.assetCode.trim();
    const name = dto.name.trim();
    if (!assetCode || !name) {
      throw new AdminAssetsRegisterValidationException('assetCode and name cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const executeCreate = (manager: typeof ds.manager) =>
        this.repository.createAsset(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          assetCode,
          name,
          category: dto.category,
          locationWithinBranch: dto.locationWithinBranch?.trim() || 'Main Floor',
          purchaseDate: dto.purchaseDate ? dto.purchaseDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
          purchaseCostMinor: dto.purchaseCostMinor,
          currentBookValueMinor: dto.currentBookValueMinor ?? dto.purchaseCostMinor,
          currency: dto.currency ?? 'INR',
          vendorName: dto.vendorName?.trim() || 'Direct',
          vendorContact: dto.vendorContact?.trim() || null,
          warrantyExpiryDate: dto.warrantyExpiryDate ? dto.warrantyExpiryDate.slice(0, 10) : null,
          amcStatus: dto.amcStatus ?? 'NOT_APPLICABLE',
          amcVendorName: dto.amcVendorName?.trim() || null,
          amcVendorContact: dto.amcVendorContact?.trim() || null,
          amcExpiryDate: dto.amcExpiryDate ? dto.amcExpiryDate.slice(0, 10) : null,
          lastServiceDate: dto.lastServiceDate ? dto.lastServiceDate.slice(0, 10) : null,
          nextScheduledServiceDate: dto.nextScheduledServiceDate ? dto.nextScheduledServiceDate.slice(0, 10) : null,
          status: dto.status ?? 'OPERATIONAL',
          serialNumber: dto.serialNumber?.trim() || null,
          notes: dto.notes?.trim() || null,
        });
      const created = typeof ds.transaction === 'function' ? await ds.transaction(executeCreate) : await executeCreate(ds.manager);
      return { success: true, message: 'ADMIN.ASSET_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') {
        throw new AdminAssetsRegisterConflictException('Asset code already exists for this gym');
      }
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }

  /**
   * @description Executes updateAsset operation.
   * @returns Promise resolving to the operation result.
   */
  async updateAsset(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminAssetsRegisterValidationException('Invalid asset update payload');
    }
    const dto = plainToInstance(AdminAssetsRegisterUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAssetsRegisterValidationException('Validation failed');
    if (dto.name !== undefined && dto.name.trim().length === 0) {
      throw new AdminAssetsRegisterValidationException('name cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateAsset(
        ds.manager,
        validLibraryId,
        validId,
        {
          name: dto.name?.trim(),
          category: dto.category,
          locationWithinBranch: dto.locationWithinBranch?.trim(),
          currentBookValueMinor: dto.currentBookValueMinor,
          status: dto.status,
          lastServiceDate: dto.lastServiceDate ? dto.lastServiceDate.slice(0, 10) : undefined,
          nextScheduledServiceDate: dto.nextScheduledServiceDate ? dto.nextScheduledServiceDate.slice(0, 10) : undefined,
          serialNumber: dto.serialNumber?.trim(),
          notes: dto.notes?.trim(),
        },
        validBranchId,
      );
      return { success: true, message: 'ADMIN.ASSET_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }

  /**
   * @description Executes updateAmc operation.
   * @returns Promise resolving to the operation result.
   */
  async updateAmc(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminAssetsRegisterValidationException('Invalid AMC update payload');
    }
    const dto = plainToInstance(AdminAssetsRegisterUpdateAmcDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAssetsRegisterValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateAmc(
        ds.manager,
        validLibraryId,
        validId,
        {
          amcStatus: dto.amcStatus,
          amcVendorName: dto.amcVendorName?.trim(),
          amcVendorContact: dto.amcVendorContact?.trim(),
          amcExpiryDate: dto.amcExpiryDate ? dto.amcExpiryDate.slice(0, 10) : undefined,
          lastServiceDate: dto.lastServiceDate ? dto.lastServiceDate.slice(0, 10) : undefined,
          nextScheduledServiceDate: dto.nextScheduledServiceDate ? dto.nextScheduledServiceDate.slice(0, 10) : undefined,
          notes: dto.notes?.trim() || undefined,
        },
        validBranchId,
      );
      return { success: true, message: 'ADMIN.ASSET_AMC_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }

  async deleteAsset(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteAsset(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.ASSET_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAssetsRegisterTransactionFailedException();
    }
  }
}
