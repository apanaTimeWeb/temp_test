// RESPONSIBILITY: Service orchestrating manager daily cash settlements, KPIs, CSV export, audit logs, and outbox events.
// FLOW: ManagerAccountingDailySettlementControllers -> ManagerAccountingDailySettlementService -> Repository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_DAILY_SETTLEMENT_ALLOWED_SHIFTS,
  MANAGER_DAILY_SETTLEMENT_EXPORT_PAGE_SIZE,
  MANAGER_DAILY_SETTLEMENT_MAX_EXPORT_ROWS,
  MANAGER_DAILY_SETTLEMENT_MAX_SHIFT_LENGTH,
  MANAGER_DAILY_SETTLEMENT_MESSAGES,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import {
  ManagerAccountingDailySettlementConflictException,
  ManagerAccountingDailySettlementDatabaseUnavailableException,
  ManagerAccountingDailySettlementForbiddenException,
  ManagerAccountingDailySettlementNotFoundException,
  ManagerAccountingDailySettlementTransactionFailedException,
  ManagerAccountingDailySettlementValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';
import { escapeCsvCell, formatMinorToMajorCsv } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement.mapper.js';
import { recordSettlementAuditAndOutbox } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement-audit.helper.js';
import { ManagerAccountingDailySettlementRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
  ManagerDailySettlementShiftOptionDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import type {
  ManagerDailySettlementActorContext,
  ManagerDailySettlementExportResult,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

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
 * Orchestrates tenant/branch-scoped daily cash settlement queries, exports, and atomic settlement writes.
 */
@Injectable()
export class ManagerAccountingDailySettlementService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAccountingDailySettlementRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAccountingDailySettlementValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertValidDate(raw: string | undefined, field: string): string | undefined {
    if (!raw?.trim()) return undefined;
    const match = DATE_PREFIX_RE.exec(raw.trim());
    if (!match) throw new ManagerAccountingDailySettlementValidationException(`Valid ${field} date is required`);
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
      throw new ManagerAccountingDailySettlementValidationException(`Invalid calendar date for ${field}`);
    }
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAccountingDailySettlementDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private resolveEffectiveBranchId(requested: string | undefined, actor?: ManagerDailySettlementActorContext): string | undefined {
    const cleanRequested = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const cleanActorBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (cleanActorBranch && cleanRequested && cleanActorBranch !== cleanRequested) {
      throw new ManagerAccountingDailySettlementForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return cleanActorBranch ?? cleanRequested;
  }

  private async verifyWriteBranchId(em: EntityManager, libraryId: string, candidate: string | undefined): Promise<string> {
    const branchId = candidate ?? (await this.repository.resolveDefaultBranchId(em, libraryId));
    if (!branchId) {
      throw new ManagerAccountingDailySettlementNotFoundException('No active branch found for daily settlement.');
    }
    const belongs = await this.repository.branchBelongsToLibrary(em, libraryId, branchId);
    if (!belongs) {
      throw new ManagerAccountingDailySettlementNotFoundException('Target branch not found in authenticated library.');
    }
    return branchId;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgCode(err);
    if (pgCode === '23505') throw new ManagerAccountingDailySettlementConflictException(false, 'Duplicate settlement shift conflict.');
    if (pgCode === '22P02') throw new ManagerAccountingDailySettlementValidationException('Invalid identifier or input syntax.');
    throw new ManagerAccountingDailySettlementTransactionFailedException();
  }

  /**
   * Lists paginated daily cash settlements strictly scoped to JWT libraryId and optional/forced branchId.
   */
  async listSettlements(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
    actor?: ManagerDailySettlementActorContext,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveEffectiveBranchId(query.branchId, actor);
    const validDate = this.assertValidDate(query.date, 'date');
    const ds = this.assertDb();
    try {
      const result = await this.repository.listSettlements(ds.manager, validLibraryId, {
        ...query,
        branchId: validBranchId,
        date: validDate,
      });
      return {
        success: true,
        message: MANAGER_DAILY_SETTLEMENT_MESSAGES.LISTED,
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
   * Loads daily cash, UPI, expense, expected closing, and settlement status KPIs in tenant timezone.
   */
  async getKpis(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
    actor?: ManagerDailySettlementActorContext,
  ): Promise<ApiSuccess<ManagerDailySettlementKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveEffectiveBranchId(query.branchId, actor);
    const validDate = this.assertValidDate(query.date, 'date');
    const ds = this.assertDb();
    try {
      const data = await this.repository.getKpis(ds.manager, validLibraryId, {
        ...query,
        branchId: validBranchId,
        date: validDate,
        allDates: query.allDates,
      });
      return {
        success: true,
        message: MANAGER_DAILY_SETTLEMENT_MESSAGES.KPIS_LOADED,
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /** Lists active branch shifts from admin_shifts for Toolbar filtering and empty-date settlement initiation (MGR-27.2/27.4). */
  async listActiveShifts(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
    actor?: ManagerDailySettlementActorContext,
  ): Promise<ApiSuccess<ManagerDailySettlementShiftOptionDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveEffectiveBranchId(query.branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.repository.listActiveShifts(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: MANAGER_DAILY_SETTLEMENT_MESSAGES.LISTED,
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports filtered daily settlements as a formula-safe RFC 4180 CSV bounded at MANAGER_DAILY_SETTLEMENT_MAX_EXPORT_ROWS.
   */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
    actor?: ManagerDailySettlementActorContext,
  ): Promise<ApiSuccess<ManagerDailySettlementExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveEffectiveBranchId(query.branchId, actor);
    const validDate = this.assertValidDate(query.date, 'date');
    const ds = this.assertDb();
    try {
      const rows: ManagerDailySettlementDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_DAILY_SETTLEMENT_MAX_EXPORT_ROWS) {
        const batch = await this.repository.listSettlements(ds.manager, validLibraryId, {
          branchId: validBranchId,
          date: validDate,
          status: query.status,
          page,
          limit: MANAGER_DAILY_SETTLEMENT_EXPORT_PAGE_SIZE,
        });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_DAILY_SETTLEMENT_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_DAILY_SETTLEMENT_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length;
      const businessDate = (await this.repository.resolveTenantBusinessDate(ds.manager, validLibraryId)) || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      const header = 'Date,Shift,Manager,Currency,Opening Cash,Cash Collected,UPI Collected,Card Collected,Bank Collected,Expenses,Expected Closing,Actual Handover,Retained Float,Difference,Bank Reference,Manager Notes,Status';
      const lines = bounded.map((r) => {
        const c = r.currency || 'INR';
        const fmt = (n: number) => escapeCsvCell(formatMinorToMajorCsv(n, c));
        return [
          escapeCsvCell(r.settlementDate), escapeCsvCell(r.shiftName), escapeCsvCell(r.managerName), escapeCsvCell(c),
          fmt(r.openingCashMinor), fmt(r.cashCollectedMinor), fmt(r.upiCollectedMinor), fmt(r.cardCollectedMinor ?? 0), fmt(r.bankCollectedMinor ?? 0),
          fmt(r.expensesPaidMinor), fmt(r.expectedClosingCashMinor), fmt(r.actualHandoverCashMinor), fmt(r.retainedFloatMinor ?? 0),
          fmt(r.differenceMinor), escapeCsvCell(r.bankReferenceNumber ?? ''), escapeCsvCell(r.managerNotes ?? ''), escapeCsvCell(r.status),
        ].join(',');
      });
      return {
        success: true,
        message: MANAGER_DAILY_SETTLEMENT_MESSAGES.EXPORTED,
        data: {
          filename: `manager-daily-settlements-${businessDate}.csv`,
          csv: `\uFEFF${[header, ...lines].join('\r\n')}`,
          count: bounded.length,
          totalMatching,
          truncated,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically submits a shift cash handover settlement with audit log and canonical transactional outbox event.
   */
  async settleShift(
    libraryId: string | undefined,
    shift: string,
    dto: SettleManagerShiftDto,
    actor?: ManagerDailySettlementActorContext,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const candidateBranchId = this.resolveEffectiveBranchId(dto.branchId, actor);
    const validSettlementDate = this.assertValidDate(dto.settlementDate, 'settlementDate');
    const trimmedShift = shift?.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!trimmedShift || trimmedShift.length > MANAGER_DAILY_SETTLEMENT_MAX_SHIFT_LENGTH) {
      throw new ManagerAccountingDailySettlementValidationException(
        `Valid shift name (${MANAGER_DAILY_SETTLEMENT_ALLOWED_SHIFTS.join(', ')}) is required`,
      );
    }
    const isAllowlisted = (MANAGER_DAILY_SETTLEMENT_ALLOWED_SHIFTS as readonly string[]).includes(trimmedShift.toUpperCase());
    const ds = this.assertDb();
    const requestId = randomUUID();
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    try {
      const data = await ds.transaction(async (em) => {
        const branchId = await this.verifyWriteBranchId(em, validLibraryId, candidateBranchId);
        if (!isAllowlisted) {
          const activeShifts = await this.repository.listActiveShifts(em, validLibraryId, branchId);
          const matchesDbShift = activeShifts.some(
            (s) => s.name.trim().toLowerCase() === trimmedShift.toLowerCase(),
          );
          if (!matchesDbShift) {
            throw new ManagerAccountingDailySettlementValidationException(
              `Valid shift name (${MANAGER_DAILY_SETTLEMENT_ALLOWED_SHIFTS.join(', ')}) or active branch shift is required`,
            );
          }
        }
        const persisted = await this.repository.settleShift(em, validLibraryId, branchId, validActorId, trimmedShift, {
          ...dto,
          settlementDate: validSettlementDate,
        });
        await recordSettlementAuditAndOutbox(em, { libraryId: validLibraryId, branchId, actorId: validActorId, actorRole, requestId, persisted });
        return persisted.settlement;
      });
      return {
        success: true,
        message: MANAGER_DAILY_SETTLEMENT_MESSAGES.SETTLED,
        data,
        requestId,
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }
}
