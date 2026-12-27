// RESPONSIBILITY: Service orchestrating manager asset maintenance logs, options, CSV export, audit logs, and outbox events.
// FLOW: ManagerAssetsMaintenanceControllers -> ManagerAssetsMaintenanceService -> Read/Write Repos -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_ASSETS_MAINTENANCE_EVENTS,
  MANAGER_ASSETS_MAINTENANCE_EXPORT_PAGE_SIZE,
  MANAGER_ASSETS_MAINTENANCE_MAX_EXPORT_ROWS,
  MANAGER_ASSETS_MAINTENANCE_MESSAGES,
  MANAGER_ASSET_MAINTENANCE_STATUS_MAP,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import {
  ManagerAssetsMaintenanceConflictException,
  ManagerAssetsMaintenanceDatabaseUnavailableException,
  ManagerAssetsMaintenanceForbiddenException,
  ManagerAssetsMaintenanceTransactionFailedException,
  ManagerAssetsMaintenanceValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance.mapper.js';
import { recordMaintenanceAuditAndOutbox } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance-audit.helper.js';
import { ManagerAssetsMaintenanceReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance-read.repository.js';
import { ManagerAssetsMaintenanceRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type {
  CreateManagerAssetMaintenanceDto,
  ManagerAssetsMaintenanceQueryDto,
  UpdateManagerAssetMaintenanceStatusDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import type {
  ManagerAssetMaintenanceActorContext,
  ManagerAssetMaintenanceExportResult,
  ManagerAssetMaintenanceKpisResult,
  ManagerAssetOptionItem,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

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
 * Orchestrates tenant/branch-scoped maintenance ticket lifecycle, auto-expense linkage, and bounded CSV exports.
 */
@Injectable()
export class ManagerAssetsMaintenanceService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerAssetsMaintenanceReadRepository,
    private readonly repository: ManagerAssetsMaintenanceRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAssetsMaintenanceValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertValidDate(raw: string | undefined, field: string): string | null {
    if (!raw?.trim()) return null;
    const match = DATE_PREFIX_RE.exec(raw.trim());
    if (!match) throw new ManagerAssetsMaintenanceValidationException(`Valid ${field} date is required`);
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
      throw new ManagerAssetsMaintenanceValidationException(`Invalid calendar date for ${field}`);
    }
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAssetsMaintenanceDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerAssetMaintenanceActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAssetsMaintenanceForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerAssetsMaintenanceConflictException('CONFLICT', 'Duplicate maintenance record conflict.');
    if (code === '22P02' || code === '22001' || code === '23503' || code === '23514') {
      throw new ManagerAssetsMaintenanceValidationException('Invalid input or constraint violation.');
    }
    throw new ManagerAssetsMaintenanceTransactionFailedException();
  }

  /**
   * Lists paginated asset maintenance logs scoped to verified JWT libraryId and branch scope.
   */
  async listLogs(libraryId: string | undefined, query: ManagerAssetsMaintenanceQueryDto, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<ManagerAssetMaintenanceDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const mappedStatus = query.status ? MANAGER_ASSET_MAINTENANCE_STATUS_MAP[query.status] : undefined;
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.listLogs(ds.manager, validLibraryId, {
        branchId: validBranchId, status: mappedStatus, priority: query.priority, maintenanceType: query.maintenanceType,
        search: query.search?.trim() || undefined, page: query.page, limit: query.limit,
      });
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.LISTED, data: result.items, meta: buildPaginationMeta(result.total, result.page, result.limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Returns exact SQL-aggregated KPI summary scoped to verified JWT libraryId and branch scope.
   */
  async getKpis(libraryId: string | undefined, branchId?: string, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<ManagerAssetMaintenanceKpisResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.readRepository.getKpis(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.KPIS_RETRIEVED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports filtered asset maintenance logs as bounded, formula-safe RFC 4180 CSV.
   */
  async exportCsv(libraryId: string | undefined, query: ManagerAssetsMaintenanceQueryDto, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<ManagerAssetMaintenanceExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const mappedStatus = query.status ? MANAGER_ASSET_MAINTENANCE_STATUS_MAP[query.status] : undefined;
    const ds = this.assertDb();
    try {
      const rows: ManagerAssetMaintenanceDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_ASSETS_MAINTENANCE_MAX_EXPORT_ROWS) {
        const batch = await this.readRepository.listLogs(ds.manager, validLibraryId, {
          branchId: validBranchId, status: mappedStatus, priority: query.priority, maintenanceType: query.maintenanceType,
          search: query.search?.trim() || undefined, page, limit: MANAGER_ASSETS_MAINTENANCE_EXPORT_PAGE_SIZE,
        });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_ASSETS_MAINTENANCE_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_ASSETS_MAINTENANCE_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length;
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const header = ['Asset Code', 'Asset Name', 'Issue', 'Reported Date', 'Scheduled Date', 'Completed Date', 'Vendor', 'Currency', 'Cost', 'Status'].join(',');
      const lines = bounded.map((r) => [
        escapeCsvCell(r.assetCode), escapeCsvCell(r.assetName), escapeCsvCell(r.issue),
        escapeCsvCell(r.reportedDate), escapeCsvCell(r.scheduledDate ?? ''), escapeCsvCell(r.completedDate ?? ''),
        escapeCsvCell(r.vendorName ?? ''), escapeCsvCell(r.currency), formatMinorToMajorCsv(r.costMinor, r.currency), escapeCsvCell(r.status),
      ].join(','));
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.EXPORTED, data: { filename: `manager-asset-maintenance-${businessDate}.csv`, csv: `\uFEFF${[header, ...lines].join('\r\n')}`, count: bounded.length, totalMatching, truncated }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically creates a maintenance ticket, moves asset to UNDER_REPAIR, and records audit + outbox event.
   */
  async createLog(libraryId: string | undefined, dto: CreateManagerAssetMaintenanceDto, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const scheduledDate = this.assertValidDate(dto.scheduledDate, 'scheduledDate');
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const today = await this.readRepository.resolveTenantBusinessDate(em, validLibraryId);
        if (scheduledDate && scheduledDate < today) {
          throw new ManagerAssetsMaintenanceValidationException('Scheduled date cannot be earlier than reported date.');
        }
        const created = await this.repository.createLog(em, validLibraryId, today, scheduledDate, dto, jwtBranchId);
        await recordMaintenanceAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: created.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ASSET_MAINTENANCE_CREATED', eventType: MANAGER_ASSETS_MAINTENANCE_EVENTS.ASSET_UPDATED,
          resourceType: 'manager_asset_maintenance_logs', resourceId: created.id, aggregateId: created.assetId,
          oldValue: null, newValue: { assetId: created.assetId, status: created.status, costMinor: created.costMinor },
          detail: `Asset maintenance ticket created (${created.id})`,
        });
        return created;
      });
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.CREATED, data, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically updates ticket status, optionally logs maintenance expense, restores asset to OPERATIONAL, and records audit + outbox events.
   */
  async updateStatus(libraryId: string | undefined, id: string, dto: UpdateManagerAssetMaintenanceStatusDto, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const nextStatus = MANAGER_ASSET_MAINTENANCE_STATUS_MAP[dto.status];
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const today = await this.readRepository.resolveTenantBusinessDate(em, validLibraryId);
        const outcome = await this.repository.updateStatus(
          em,
          validLibraryId,
          validId,
          nextStatus,
          dto.costMinor,
          validActorId,
          today,
          jwtBranchId,
          dto.mode,
          {
            autoPostToExpenses: dto.autoPostToExpenses,
            isPettyCashRequest: dto.isPettyCashRequest,
          },
        );
        await recordMaintenanceAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: outcome.log.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ASSET_MAINTENANCE_STATUS_UPDATED', eventType: MANAGER_ASSETS_MAINTENANCE_EVENTS.ASSET_UPDATED,
          resourceType: 'manager_asset_maintenance_logs', resourceId: outcome.log.id, aggregateId: outcome.log.assetId,
          oldValue: { status: outcome.previousStatus }, newValue: { assetId: outcome.log.assetId, status: outcome.log.status, costMinor: outcome.log.costMinor },
          detail: `Asset maintenance ticket updated to ${outcome.log.status}`,
        });
        if (outcome.createdExpenseId) {
          await recordMaintenanceAuditAndOutbox(em, {
            libraryId: validLibraryId, branchId: outcome.log.branchId, actorId: validActorId, actorRole, requestId,
            operation: 'EXPENSE_CREATED', eventType: MANAGER_ASSETS_MAINTENANCE_EVENTS.EXPENSE_CREATED,
            resourceType: 'admin_expenses', resourceId: outcome.createdExpenseId, aggregateId: outcome.createdExpenseId,
            oldValue: null, newValue: { branchId: outcome.log.branchId, amountMinor: outcome.log.costMinor, categoryName: 'Maintenance', status: 'PENDING_APPROVAL' },
            detail: `Auto-linked expense created for completed maintenance ticket ${outcome.log.id}`,
          });
        }
        return outcome.log;
      });
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.UPDATED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Lists branch-scoped asset options for creating maintenance tickets.
   */
  async listAssetOptions(libraryId: string | undefined, branchId?: string, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<ManagerAssetOptionItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.readRepository.listAssetOptions(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.OPTIONS_LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically soft-deletes a branch-scoped maintenance ticket and records audit + outbox event.
   */
  async deleteLog(libraryId: string | undefined, id: string, actor?: ManagerAssetMaintenanceActorContext): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const outcome = await ds.transaction(async (em) => {
        const deleted = await this.repository.softDeleteLog(em, validLibraryId, validId, jwtBranchId);
        await recordMaintenanceAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: deleted.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ASSET_MAINTENANCE_DELETED', eventType: MANAGER_ASSETS_MAINTENANCE_EVENTS.ASSET_UPDATED,
          resourceType: 'manager_asset_maintenance_logs', resourceId: deleted.id, aggregateId: deleted.assetId,
          oldValue: { status: deleted.previousStatus }, newValue: { assetId: deleted.assetId, deleted: true },
          detail: `Asset maintenance ticket soft-deleted (${deleted.id})`,
        });
        return { id: deleted.id, deleted: true };
      });
      return { success: true, message: MANAGER_ASSETS_MAINTENANCE_MESSAGES.DELETED, data: outcome, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }
}
