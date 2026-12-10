// RESPONSIBILITY: Service computing financial P&L reports with strict UUID & date validation.
// FLOW: AdminAccountingFinancialReportsQueryController -> AdminAccountingFinancialReportsService -> DataSource | AdminAccountingFinancialReportsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  AdminAccountingFinancialReportsDatabaseUnavailableException,
  AdminAccountingFinancialReportsTransactionFailedException,
  AdminAccountingFinancialReportsValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-exceptions/admin-accounting-financial-reports.exceptions.js';
import { AdminAccountingFinancialReportsRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-repositories/admin-accounting-financial-reports.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingFinancialReportDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * admin-accounting-financial-reports.service implementation.
 */
@Injectable()
export class AdminAccountingFinancialReportsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingFinancialReportsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminAccountingFinancialReportsValidationException(`Valid ${field} UUID is required`);
    }
    return t;
  }

  private assertDate(val: string | undefined, field: string): string | undefined {
    const t = val?.trim();
    if (!t) return undefined;
    if (!DATE_RE.test(t)) {
      throw new AdminAccountingFinancialReportsValidationException(`Valid ${field} (YYYY-MM-DD) is required`);
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminAccountingFinancialReportsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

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
      throw new AdminAccountingFinancialReportsValidationException('startDate must not be after endDate');
    }

    const ds = this.assertDb();
    try {
      const report = await this.repository.getFinancialReport(
        ds.manager,
        validLibraryId,
        validBranchId,
        validStartDate,
        validEndDate,
      );
      return {
        success: true,
        message: 'ADMIN.FINANCIAL_REPORT_GENERATED',
        data: report,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingFinancialReportsTransactionFailedException();
    }
  }
}
