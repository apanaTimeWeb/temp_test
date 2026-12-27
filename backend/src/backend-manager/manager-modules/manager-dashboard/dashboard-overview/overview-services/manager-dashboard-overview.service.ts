// RESPONSIBILITY: Service orchestrating tenant/branch-scoped manager dashboard overview with timezone-aware date range.
// FLOW: ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewService -> DataSource | repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { MANAGER_DASHBOARD_OVERVIEW_MESSAGES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';
import {
  ManagerDashboardOverviewDatabaseUnavailableException,
  ManagerDashboardOverviewForbiddenException,
  ManagerDashboardOverviewTransactionFailedException,
  ManagerDashboardOverviewValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions.js';
import { resolveOverviewDateRange } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.js';
import { ManagerDashboardOverviewCountsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.js';
import { ManagerDashboardOverviewRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDashboardOverviewDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';
import type {
  ManagerDashboardOverviewActorContext,
  ManagerDashboardOverviewFilters,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ManagerDashboardOverviewService {
  private readonly logger = new Logger(ManagerDashboardOverviewService.name);

  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerDashboardOverviewRepository,
    private readonly countsRepository: ManagerDashboardOverviewCountsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerDashboardOverviewValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerDashboardOverviewDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private resolveScopedBranch(
    requestedBranchId: string | undefined,
    actor: ManagerDashboardOverviewActorContext,
  ): string | undefined {
    const validRequested = requestedBranchId?.trim() ? this.assertUuid(requestedBranchId, 'branchId') : undefined;
    const validActorBranch = actor.actorBranchId?.trim()
      ? this.assertUuid(actor.actorBranchId, 'actorBranchId')
      : undefined;
    if (validActorBranch && validRequested && validActorBranch !== validRequested) {
      throw new ManagerDashboardOverviewForbiddenException('Cross-branch access denied');
    }
    return validActorBranch ?? validRequested;
  }

  private async runSlice(
    libraryId: string | undefined,
    branchId: string | undefined,
    filters: ManagerDashboardOverviewFilters | undefined,
    actor: ManagerDashboardOverviewActorContext,
    slice: 'overview' | 'kpis' | 'recent_activity' | 'occupancy_summary' | 'quick_stats',
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const scopedBranchId = this.resolveScopedBranch(branchId, actor);
    const ds = this.assertDb();

    try {
      if (scopedBranchId) {
        const owned = await this.countsRepository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId);
        if (!owned) {
          throw new ManagerDashboardOverviewForbiddenException('Branch does not belong to this library');
        }
      }
      let data: ManagerDashboardOverviewDomain;
      if (slice === 'recent_activity') {
        data = await this.repository.getRecentActivity(ds.manager, validLibraryId, scopedBranchId);
      } else {
        const ctx = await this.countsRepository.resolveTenantBusinessContext(ds.manager, validLibraryId);
        if (slice === 'occupancy_summary') {
          data = await this.repository.getOccupancySummary(ds.manager, validLibraryId, scopedBranchId, ctx.businessDate, ctx.timeHHMM);
        } else {
          const range = resolveOverviewDateRange(ctx.businessDate, filters, {
            timezone: ctx.timezone,
            timeHHMM: ctx.timeHHMM,
          });
          if (slice === 'kpis') data = await this.repository.getKpis(ds.manager, validLibraryId, scopedBranchId, range);
          else if (slice === 'quick_stats') data = await this.repository.getQuickStats(ds.manager, validLibraryId, scopedBranchId, range);
          else data = await this.repository.getOverview(ds.manager, validLibraryId, scopedBranchId, range);
        }
      }

      return {
        success: true,
        message: MANAGER_DASHBOARD_OVERVIEW_MESSAGES.LOADED,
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
        event: 'MANAGER.DASH_OVERVIEW.QUERY_FAILED',
        slice,
        requestId: actor.requestId ?? null,
        pgCode,
        errName,
        errMessage,
      });
      throw new ManagerDashboardOverviewTransactionFailedException();
    }
  }

  getOverview(
    libraryId?: string,
    branchId?: string,
    filters?: ManagerDashboardOverviewFilters,
    actor: ManagerDashboardOverviewActorContext = {},
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.runSlice(libraryId, branchId, filters, actor, 'overview');
  }

  getKpis(
    libraryId?: string,
    branchId?: string,
    filters?: ManagerDashboardOverviewFilters,
    actor: ManagerDashboardOverviewActorContext = {},
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.runSlice(libraryId, branchId, filters, actor, 'kpis');
  }

  getRecentActivity(
    libraryId?: string,
    branchId?: string,
    filters?: ManagerDashboardOverviewFilters,
    actor: ManagerDashboardOverviewActorContext = {},
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.runSlice(libraryId, branchId, filters, actor, 'recent_activity');
  }

  getOccupancySummary(
    libraryId?: string,
    branchId?: string,
    filters?: ManagerDashboardOverviewFilters,
    actor: ManagerDashboardOverviewActorContext = {},
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.runSlice(libraryId, branchId, filters, actor, 'occupancy_summary');
  }

  getQuickStats(
    libraryId?: string,
    branchId?: string,
    filters?: ManagerDashboardOverviewFilters,
    actor: ManagerDashboardOverviewActorContext = {},
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.runSlice(libraryId, branchId, filters, actor, 'quick_stats');
  }
}
