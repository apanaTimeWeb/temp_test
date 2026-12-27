// RESPONSIBILITY: Service orchestrating tenant/branch-scoped manager dashboard reports with timezone-aware bounds.
// FLOW: ManagerDashboardReportsQueryController -> ManagerDashboardReportsService -> DataSource | ManagerDashboardReportsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_DASHBOARD_REPORTS_MESSAGES,
  MANAGER_DASHBOARD_REPORT_RANGES,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-constants/manager-dashboard-reports.constants.js';
import {
  ManagerDashboardReportsDatabaseUnavailableException,
  ManagerDashboardReportsForbiddenException,
  ManagerDashboardReportsTransactionFailedException,
  ManagerDashboardReportsValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-exceptions/manager-dashboard-reports.exceptions.js';
import { resolveReportDateBounds } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports.mapper.js';
import { ManagerDashboardReportsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerDashboardReportRange,
  ManagerDashboardReportsDomain,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';
import type {
  ManagerDashboardReportsActorContext,
  ManagerDashboardReportsDateWindow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-types/manager-dashboard-reports.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ManagerDashboardReportsService {
  private readonly logger = new Logger(ManagerDashboardReportsService.name);

  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerDashboardReportsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerDashboardReportsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerDashboardReportsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private resolveScopedBranch(
    requestedBranchId: string | undefined,
    actor: ManagerDashboardReportsActorContext,
  ): string | undefined {
    const validRequested = requestedBranchId?.trim() ? this.assertUuid(requestedBranchId, 'branchId') : undefined;
    const validActorBranch = actor.actorBranchId?.trim()
      ? this.assertUuid(actor.actorBranchId, 'actorBranchId')
      : undefined;
    if (validActorBranch && validRequested && validActorBranch !== validRequested) {
      throw new ManagerDashboardReportsForbiddenException('Cross-branch access denied');
    }
    return validActorBranch ?? validRequested;
  }

  async getReports(
    libraryId?: string,
    branchId?: string,
    range?: string,
    customWindow?: ManagerDashboardReportsDateWindow,
    actor: ManagerDashboardReportsActorContext = {},
  ): Promise<ApiSuccess<ManagerDashboardReportsDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const scopedBranchId = this.resolveScopedBranch(branchId, actor);
    const normRange = (range?.trim() || 'This Month') as ManagerDashboardReportRange;
    if (!(MANAGER_DASHBOARD_REPORT_RANGES as readonly string[]).includes(normRange)) {
      throw new ManagerDashboardReportsValidationException('range must be This Week, This Month, or Last 30 Days');
    }
    const ds = this.assertDb();

    try {
      if (scopedBranchId) {
        const owned = await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId);
        if (!owned) {
          throw new ManagerDashboardReportsForbiddenException('Branch does not belong to this library');
        }
      }
      const ctx = await this.repository.resolveTenantBusinessContext(ds.manager, validLibraryId);
      const bounds = resolveReportDateBounds(ctx.businessDate, normRange, customWindow);
      const data = await this.repository.getReports(ds.manager, validLibraryId, bounds, scopedBranchId, ctx.timezone);
      return {
        success: true,
        message: MANAGER_DASHBOARD_REPORTS_MESSAGES.GENERATED,
        data,
        requestId: actor.requestId?.trim() || randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const pgCode = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
      const errName = err instanceof Error ? err.name : typeof err;
      const errMessage = err instanceof Error ? err.message.slice(0, 300) : 'non-error';
      this.logger.error({
        event: 'MANAGER.DASH_REPORTS.QUERY_FAILED',
        requestId: actor.requestId ?? null,
        pgCode,
        errName,
        errMessage,
      });
      throw new ManagerDashboardReportsTransactionFailedException();
    }
  }
}
