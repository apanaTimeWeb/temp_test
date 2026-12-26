// RESPONSIBILITY: Service computing financial P&L reports with strict UUID, calendar-date validation, and safe error mapping.
// FLOW: AdminAccountingFinancialReportsQueryController -> AdminAccountingFinancialReportsService -> DataSource -> Repository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_MESSAGES } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';
import {
  AdminAccountingFinancialReportsDatabaseUnavailableException,
  AdminAccountingFinancialReportsInvalidDateRangeException,
  AdminAccountingFinancialReportsTransactionFailedException,
  AdminAccountingFinancialReportsValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-exceptions/admin-accounting-financial-reports.exceptions.js';
import { AdminAccountingFinancialReportsRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-repositories/admin-accounting-financial-reports.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingFinancialReportDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

@Injectable()
export class AdminAccountingFinancialReportsService {
  private readonly logger = new Logger(AdminAccountingFinancialReportsService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingFinancialReportsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminAccountingFinancialReportsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDate(val: string | undefined, field: string): string | undefined {
    const t = val?.trim();
    if (!t) return undefined;
    if (!isValidCalendarDate(t)) throw new AdminAccountingFinancialReportsValidationException(`Valid ${field} (YYYY-MM-DD) is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminAccountingFinancialReportsDatabaseUnavailableException();
    return this.dataSource;
  }

  /** Generates a tenant/branch-scoped BigInt P&L financial report for the requested date window. */
  async getFinancialReport(
    libraryId?: string,
    branchId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<ApiSuccess<AdminAccountingFinancialReportDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validStartDate = this.assertDate(startDate, 'startDate');
    const validEndDate = this.assertDate(endDate, 'endDate');
    if (validStartDate && validEndDate && validStartDate > validEndDate) {
      throw new AdminAccountingFinancialReportsInvalidDateRangeException();
    }

    const ds = this.assertDb();
    try {
      const report = await this.repository.getFinancialReport(ds.manager, validLibraryId, validBranchId, validStartDate, validEndDate);
      return {
        success: true,
        message: ADMIN_ACCOUNTING_FINANCIAL_REPORTS_MESSAGES.GENERATED,
        data: report,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const rec = err as { code?: unknown; driverError?: { code?: unknown } } | null;
      const code = typeof rec?.code === 'string' ? rec.code : typeof rec?.driverError?.code === 'string' ? rec.driverError.code : undefined;
      if (code === '22P02' || code === '22003' || code === '22007' || code === '22008') {
        throw new AdminAccountingFinancialReportsValidationException('Invalid identifier or date parameter');
      }
      this.logger.error(JSON.stringify({ event: 'admin_accounting_financial_reports_unexpected_error', errorName: err instanceof Error ? err.name : typeof err, pgCode: code ?? null }));
      throw new AdminAccountingFinancialReportsTransactionFailedException();
    }
  }
}
