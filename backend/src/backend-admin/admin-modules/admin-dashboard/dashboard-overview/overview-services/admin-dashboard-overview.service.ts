// RESPONSIBILITY: Service serving aggregated admin dashboard overview KPIs and branch leaderboard with strict validation.
// FLOW: AdminDashboardOverviewQueryController -> AdminDashboardOverviewService -> DataSource | AdminDashboardOverviewRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ADMIN_DASHBOARD_OVERVIEW_MESSAGES,
  ADMIN_DASHBOARD_RANGE_VALUES,
  ADMIN_DASHBOARD_UUID_REGEX,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';
import {
  AdminDashboardOverviewDatabaseUnavailableException,
  AdminDashboardOverviewTransactionFailedException,
  AdminDashboardOverviewValidationException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions.js';
import { isValidIsoCalendarDate } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview.mapper.js';
import { AdminDashboardOverviewRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';
import type {
  AdminDashboardBranchSummaryResult,
  DashboardWindowOptions,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

const ALLOWED_RANGES = new Set<string>(ADMIN_DASHBOARD_RANGE_VALUES);

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

@Injectable()
export class AdminDashboardOverviewService {
  private readonly logger = new Logger(AdminDashboardOverviewService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminDashboardOverviewRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_DASHBOARD_UUID_REGEX.test(t)) {
      throw new AdminDashboardOverviewValidationException(`Valid ${field} UUID is required`, [
        { field, message: `${field} must be a valid UUID` },
      ]);
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminDashboardOverviewDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private assertIsoDate(raw: string | undefined, field: 'startDate' | 'endDate'): string | undefined {
    const trimmed = raw?.trim();
    if (!trimmed) return undefined;
    if (!isValidIsoCalendarDate(trimmed)) {
      throw new AdminDashboardOverviewValidationException(`${field} must be a valid YYYY-MM-DD calendar date`, [
        { field, message: `${field} must be a valid YYYY-MM-DD calendar date` },
      ]);
    }
    return trimmed;
  }

  private resolveRangeOptions(range?: string, startDate?: string, endDate?: string): DashboardWindowOptions {
    const trimmedRange = range?.trim();
    if (trimmedRange && !ALLOWED_RANGES.has(trimmedRange)) {
      throw new AdminDashboardOverviewValidationException('Invalid dashboard range value', [
        { field: 'range', message: `range must be one of: ${ADMIN_DASHBOARD_RANGE_VALUES.join(', ')}` },
      ]);
    }
    const safeRange = trimmedRange || 'this_month';
    const start = this.assertIsoDate(startDate, 'startDate');
    const end = this.assertIsoDate(endDate, 'endDate');
    if (safeRange === 'custom' && (!start || !end)) {
      const missing = [!start && 'startDate', !end && 'endDate'].filter((field): field is string => Boolean(field));
      throw new AdminDashboardOverviewValidationException('Both dates are required for a custom range',
        missing.map(field => ({ field, message: 'Required for a custom range' })));
    }
    if (start && end && start > end) {
      throw new AdminDashboardOverviewValidationException('startDate must be before or equal to endDate', [
        { field: 'startDate', message: 'startDate must be before or equal to endDate' },
      ]);
    }
    return { range: safeRange, startDate: start, endDate: end };
  }

  private rethrowMappedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = getPgErrorCode(err);
    const errName = err instanceof Error ? err.name : typeof err;
    this.logger.error(`DASHBOARD_OVERVIEW_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    if (code === '22P02' || code === '22007' || code === '22008') {
      throw new AdminDashboardOverviewValidationException('Invalid parameter format for dashboard query');
    }
    throw new AdminDashboardOverviewTransactionFailedException();
  }

  async getOverview(
    libraryId?: string,
    branchId?: string,
    range?: string,
    startDate?: string,
    endDate?: string,
    actorId?: string,
  ): Promise<ApiSuccess<AdminDashboardOverviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const normalizedActorId = actorId?.trim().toLowerCase();
    const validActorId =
      normalizedActorId && ADMIN_DASHBOARD_UUID_REGEX.test(normalizedActorId) ? normalizedActorId : undefined;
    const windowOpts = this.resolveRangeOptions(range, startDate, endDate);
    const ds = this.assertDb();
    try {
      const overview = await this.repository.getOverview(
        ds.manager,
        validLibraryId,
        validBranchId,
        windowOpts,
        validActorId,
      );
      return {
        success: true,
        message: ADMIN_DASHBOARD_OVERVIEW_MESSAGES.OVERVIEW_RETRIEVED,
        data: overview,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async getBranchSummary(
    libraryId?: string,
    range?: string,
    branchId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<ApiSuccess<AdminDashboardBranchSummaryResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const windowOpts = this.resolveRangeOptions(range, startDate, endDate);
    const ds = this.assertDb();
    try {
      const result = await this.repository.getBranchSummary(ds.manager, validLibraryId, windowOpts, validBranchId);
      return {
        success: true,
        message: ADMIN_DASHBOARD_OVERVIEW_MESSAGES.BRANCH_SUMMARY_RETRIEVED,
        data: result,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }
}
