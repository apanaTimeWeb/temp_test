// RESPONSIBILITY: Service orchestrating manager branch asset register CRUD, bounded CSV export, audit logs, and outbox events.
// FLOW: ManagerAssetsRegisterControllers -> ManagerAssetsRegisterService -> Read/Write Repos -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY,
  MANAGER_ASSETS_REGISTER_EVENTS,
  MANAGER_ASSETS_REGISTER_EXPORT_PAGE_SIZE,
  MANAGER_ASSETS_REGISTER_MAX_EXPORT_ROWS,
  MANAGER_ASSETS_REGISTER_MESSAGES,
  MANAGER_ASSET_REGISTER_STATUS_MAP,
  ManagerAssetRegisterStatus,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import {
  ManagerAssetsRegisterConflictException,
  ManagerAssetsRegisterDatabaseUnavailableException,
  ManagerAssetsRegisterForbiddenException,
  ManagerAssetsRegisterNotFoundException,
  ManagerAssetsRegisterTransactionFailedException,
  ManagerAssetsRegisterValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register.mapper.js';
import { recordAssetRegisterAuditAndOutbox } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-audit.helper.js';
import { ManagerAssetsRegisterReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-read.repository.js';
import { ManagerAssetsRegisterRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  CreateManagerAssetDto,
  ManagerAssetsRegisterQueryDto,
  UpdateManagerAssetDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';
import type {
  ManagerAssetRegisterActorContext,
  ManagerAssetRegisterExportResult,
  ManagerAssetRegisterKpisResult,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-types/manager-assets-register.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates tenant/branch-scoped asset register CRUD, bounded CSV export, audit trail, and outbox events.
 */
@Injectable()
export class ManagerAssetsRegisterService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerAssetsRegisterReadRepository,
    private readonly repository: ManagerAssetsRegisterRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAssetsRegisterValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertValidDate(raw: string | undefined, field: string): string | null {
    if (!raw?.trim()) return null;
    const match = DATE_PREFIX_RE.exec(raw.trim());
    if (!match) throw new ManagerAssetsRegisterValidationException(`Valid ${field} date is required`);
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
      throw new ManagerAssetsRegisterValidationException(`Invalid calendar date for ${field}`);
    }
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAssetsRegisterDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerAssetRegisterActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAssetsRegisterForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerAssetsRegisterConflictException('Duplicate asset code conflict.');
    if (code === '22P02' || code === '22001' || code === '23503' || code === '23514') {
      throw new ManagerAssetsRegisterValidationException('Invalid input or constraint violation.');
    }
    throw new ManagerAssetsRegisterTransactionFailedException();
  }

  /**
   * Lists paginated assets scoped to verified JWT libraryId and branch scope.
   */
  async listAssets(libraryId: string | undefined, query: ManagerAssetsRegisterQueryDto, actor?: ManagerAssetRegisterActorContext): Promise<ApiSuccess<ManagerAssetRegisterDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const mappedStatus = query.status ? MANAGER_ASSET_REGISTER_STATUS_MAP[query.status] : undefined;
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.listAssets(ds.manager, validLibraryId, {
        branchId: validBranchId,
        status: mappedStatus,
        category: query.category?.trim() || undefined,
        search: query.search?.trim() || undefined,
        page: query.page,
        limit: query.limit,
      });
      return { success: true, message: MANAGER_ASSETS_REGISTER_MESSAGES.LISTED, data: result.items, meta: buildPaginationMeta(result.total, result.page, result.limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Returns exact SQL-aggregated KPI summary scoped to verified JWT libraryId and branch scope.
   */
  async getKpis(libraryId: string | undefined, branchId?: string, actor?: ManagerAssetRegisterActorContext): Promise<ApiSuccess<ManagerAssetRegisterKpisResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.readRepository.getKpis(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: MANAGER_ASSETS_REGISTER_MESSAGES.KPIS_RETRIEVED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports filtered assets as bounded, formula-safe RFC 4180 CSV.
   */
  async exportCsv(libraryId: string | undefined, query: ManagerAssetsRegisterQueryDto, actor?: ManagerAssetRegisterActorContext): Promise<ApiSuccess<ManagerAssetRegisterExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const mappedStatus = query.status ? MANAGER_ASSET_REGISTER_STATUS_MAP[query.status] : undefined;
    const ds = this.assertDb();
    try {
      const rows: ManagerAssetRegisterDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_ASSETS_REGISTER_MAX_EXPORT_ROWS) {
        const batch = await this.readRepository.listAssets(ds.manager, validLibraryId, {
          branchId: validBranchId,
          status: mappedStatus,
          category: query.category?.trim() || undefined,
          search: query.search?.trim() || undefined,
          page,
          limit: MANAGER_ASSETS_REGISTER_EXPORT_PAGE_SIZE,
        });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_ASSETS_REGISTER_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_ASSETS_REGISTER_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length;
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const header = ['Asset Code', 'Name', 'Category', 'Location', 'Currency', 'Purchase Cost', 'Book Value', 'Purchase Date', 'Warranty Expiry', 'Serial Number', 'Vendor', 'Status'].join(',');
      const lines = bounded.map((r) => [
        escapeCsvCell(r.assetCode), escapeCsvCell(r.name), escapeCsvCell(r.category),
        escapeCsvCell(r.locationWithinBranch ?? ''), escapeCsvCell(r.currency),
        formatMinorToMajorCsv(r.purchaseCostMinor, r.currency), formatMinorToMajorCsv(r.currentBookValueMinor, r.currency),
        escapeCsvCell(r.purchaseDate ?? ''), escapeCsvCell(r.warrantyExpiryDate ?? ''),
        escapeCsvCell(r.serialNumber ?? ''), escapeCsvCell(r.vendorName ?? ''), escapeCsvCell(r.status),
      ].join(','));
      return { success: true, message: MANAGER_ASSETS_REGISTER_MESSAGES.EXPORTED, data: { filename: `manager-assets-${businessDate}.csv`, csv: `\uFEFF${[header, ...lines].join('\r\n')}`, count: bounded.length, totalMatching, truncated }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically creates a branch asset with verified branch ownership, audit log, and outbox event.
   */
  async createAsset(libraryId: string | undefined, dto: CreateManagerAssetDto, actor?: ManagerAssetRegisterActorContext): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const requestedBranchId = this.resolveBranchId(dto.branchId, actor);
    const explicitPurchaseDate = this.assertValidDate(dto.purchaseDate, 'purchaseDate');
    const explicitWarrantyDate = this.assertValidDate(dto.warrantyExpiryDate, 'warrantyExpiryDate');
    const resolvedStatus = dto.status ? MANAGER_ASSET_REGISTER_STATUS_MAP[dto.status] : ManagerAssetRegisterStatus.OPERATIONAL;
    const resolvedCurrency = dto.currency?.trim().toUpperCase() || MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const resolvedBranchId = requestedBranchId ?? (await this.readRepository.resolveDefaultBranchId(em, validLibraryId)) ?? undefined;
        if (!resolvedBranchId) throw new ManagerAssetsRegisterValidationException('Valid branchId UUID is required');
        const ownsBranch = await this.readRepository.branchBelongsToLibrary(em, validLibraryId, resolvedBranchId);
        if (!ownsBranch) throw new ManagerAssetsRegisterNotFoundException('Branch not found in tenant scope.');
        const purchaseDate = explicitPurchaseDate ?? (await this.readRepository.resolveTenantBusinessDate(em, validLibraryId));
        const created = await this.repository.createAsset(em, validLibraryId, resolvedBranchId, purchaseDate, dto, resolvedStatus, resolvedCurrency, explicitWarrantyDate);
        await recordAssetRegisterAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: created.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ASSET_CREATED', eventType: MANAGER_ASSETS_REGISTER_EVENTS.CREATED, assetId: created.id,
          oldValue: null, newValue: { assetCode: created.assetCode, name: created.name, status: created.status, purchaseCostMinor: created.purchaseCostMinor },
          detail: `Asset registered (${created.assetCode})`,
        });
        return created;
      });
      return { success: true, message: MANAGER_ASSETS_REGISTER_MESSAGES.CREATED, data, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically updates a branch-scoped asset with audit log and outbox event.
   */
  async updateAsset(libraryId: string | undefined, id: string, dto: UpdateManagerAssetDto, actor?: ManagerAssetRegisterActorContext): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const nextStatus = dto.status ? MANAGER_ASSET_REGISTER_STATUS_MAP[dto.status] : null;
    const normalizedDates = {
      ...(dto.purchaseDate !== undefined ? { purchaseDate: this.assertValidDate(dto.purchaseDate, 'purchaseDate') } : {}),
      ...(dto.warrantyExpiryDate !== undefined ? { warrantyExpiryDate: this.assertValidDate(dto.warrantyExpiryDate, 'warrantyExpiryDate') } : {}),
    };
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const outcome = await this.repository.updateAsset(em, validLibraryId, validId, dto, nextStatus, normalizedDates, jwtBranchId);
        await recordAssetRegisterAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: outcome.asset.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ASSET_UPDATED', eventType: MANAGER_ASSETS_REGISTER_EVENTS.UPDATED, assetId: outcome.asset.id,
          oldValue: { name: outcome.previousName, status: outcome.previousStatus },
          newValue: { assetCode: outcome.asset.assetCode, name: outcome.asset.name, status: outcome.asset.status },
          detail: `Asset updated (${outcome.asset.assetCode})`,
        });
        return outcome.asset;
      });
      return { success: true, message: MANAGER_ASSETS_REGISTER_MESSAGES.UPDATED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically soft-deletes a branch-scoped asset with audit log and outbox event.
   */
  async deleteAsset(libraryId: string | undefined, id: string, actor?: ManagerAssetRegisterActorContext): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const deleted = await this.repository.softDeleteAsset(em, validLibraryId, validId, jwtBranchId);
        await recordAssetRegisterAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: deleted.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ASSET_DELETED', eventType: MANAGER_ASSETS_REGISTER_EVENTS.DELETED, assetId: deleted.id,
          oldValue: { assetCode: deleted.assetCode, status: deleted.previousStatus },
          newValue: { assetCode: deleted.assetCode, deleted: true },
          detail: `Asset soft-deleted (${deleted.assetCode})`,
        });
        return { id: deleted.id, deleted: true };
      });
      return { success: true, message: MANAGER_ASSETS_REGISTER_MESSAGES.DELETED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }
}
