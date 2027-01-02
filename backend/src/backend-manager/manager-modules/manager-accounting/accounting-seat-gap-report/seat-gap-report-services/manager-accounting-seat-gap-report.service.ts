// RESPONSIBILITY: Service orchestrating manager seat gap report, matching leads, CSV export, audit logs, and outbox events.
// FLOW: ManagerAccountingSeatGapReportControllers -> ManagerAccountingSeatGapReportService -> Read/Write Repos -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_SEAT_GAP_EXPORT_PAGE_SIZE,
  MANAGER_SEAT_GAP_MAX_EXPORT_ROWS,
  MANAGER_SEAT_GAP_MESSAGES,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import {
  ManagerAccountingSeatGapConflictException,
  ManagerAccountingSeatGapDatabaseUnavailableException,
  ManagerAccountingSeatGapForbiddenException,
  ManagerAccountingSeatGapTransactionFailedException,
  ManagerAccountingSeatGapValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report.mapper.js';
import {
  recordSeatGapAuditAndOutbox,
  resolveSeatGapBusinessDate,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-audit.helper.js';
import { ManagerAccountingSeatGapReportReadRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-read.repository.js';
import { ManagerAccountingSeatGapReportRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';
import type {
  ManagerSeatGapActorContext,
  ManagerSeatGapExportResult,
  ManagerSeatGapLeadItem,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates tenant/branch-scoped seat gap reports, matching leads, CSV exports, and safe status toggles.
 */
@Injectable()
export class ManagerAccountingSeatGapReportService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerAccountingSeatGapReportReadRepository,
    private readonly repository: ManagerAccountingSeatGapReportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAccountingSeatGapValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAccountingSeatGapDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerSeatGapActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAccountingSeatGapForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerAccountingSeatGapConflictException(false, 'Seat gap conflict.');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerAccountingSeatGapValidationException('Invalid UUID, value length, or reference.');
    }
    throw new ManagerAccountingSeatGapTransactionFailedException();
  }

  async listBranchShifts(libraryId?: string, branchId?: string, actor?: ManagerSeatGapActorContext): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try { return { success: true, message: MANAGER_SEAT_GAP_MESSAGES.REPORT_LOADED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, validBranchId), requestId: randomUUID(), statusCode: HttpStatus.OK }; } catch (err) { this.mapError(err); }
  }

  /**
   * Lists shift-wise seat capacity vs occupancy revenue gap with canonical PaginationMeta.
   */
  async getReport(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
    actor?: ManagerSeatGapActorContext,
  ): Promise<ApiSuccess<ManagerSeatGapReportRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.getSeatGapReport(ds.manager, validLibraryId, validBranchId, pagination);
      return {
        success: true,
        message: MANAGER_SEAT_GAP_MESSAGES.REPORT_LOADED,
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports seat gap revenue report as bounded, formula-safe RFC 4180 CSV.
   */
  async exportCsv(
    libraryId?: string,
    branchId?: string,
    actor?: ManagerSeatGapActorContext,
  ): Promise<ApiSuccess<ManagerSeatGapExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const rows: ManagerSeatGapReportRowDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_SEAT_GAP_MAX_EXPORT_ROWS) {
        const batch = await this.readRepository.getSeatGapReport(ds.manager, validLibraryId, validBranchId, {
          page,
          limit: MANAGER_SEAT_GAP_EXPORT_PAGE_SIZE,
        });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_SEAT_GAP_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_SEAT_GAP_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length;
      const header = ['Seat No', 'Shift', 'Floor', 'Last Occupied Date', 'Gap Days', 'Currency', 'Revenue Loss', 'Status'].join(',');
      const lines = bounded.map((r) =>
        [
          escapeCsvCell(r.seatCode),
          escapeCsvCell(r.shiftName),
          escapeCsvCell(r.floor),
          escapeCsvCell(r.lastOccupiedDate),
          String(r.gapDays),
          escapeCsvCell(r.currency),
          formatMinorToMajorCsv(r.revenueLossMinor, r.currency),
          escapeCsvCell(r.status),
        ].join(','),
      );
      const businessDate = await resolveSeatGapBusinessDate(ds.manager, validLibraryId);
      return {
        success: true,
        message: MANAGER_SEAT_GAP_MESSAGES.EXPORTED,
        data: { filename: `manager-seat-gap-report-${businessDate}.csv`, csv: `\uFEFF${[header, ...lines].join('\r\n')}`, count: bounded.length, totalMatching, truncated },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Lists active waitlist enquiries matching vacant seat capacity gaps with canonical PaginationMeta.
   */
  async listMatchingLeads(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
    actor?: ManagerSeatGapActorContext,
  ): Promise<ApiSuccess<ManagerSeatGapLeadItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.listMatchingLeads(ds.manager, validLibraryId, validBranchId, pagination);
      return {
        success: true,
        message: MANAGER_SEAT_GAP_MESSAGES.LEADS_LOADED,
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically toggles branch-scoped shift or non-occupied seat maintenance status with audit log and outbox event.
   */
  async updateStatus(
    libraryId: string | undefined,
    id: string,
    status: 'vacant' | 'maintenance',
    actor?: ManagerSeatGapActorContext,
  ): Promise<ApiSuccess<{ id: string; status: 'vacant' | 'maintenance' }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const outcome = await this.repository.updateStatus(em, validLibraryId, validId, status, jwtBranchId);
        await recordSeatGapAuditAndOutbox(em, { libraryId: validLibraryId, actorId: validActorId, actorRole, requestId, outcome });
        return { id: outcome.id, status: outcome.status };
      });
      return { success: true, message: MANAGER_SEAT_GAP_MESSAGES.STATUS_UPDATED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }
}
