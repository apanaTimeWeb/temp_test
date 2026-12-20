// RESPONSIBILITY: Service orchestrating tenant/branch-scoped manager dashboard overview with timezone-aware date range.
// FLOW: ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewService -> DataSource | repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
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

  async getOverview(
    libraryId?: string,
    branchId?: string,
    filters?: ManagerDashboardOverviewFilters,
    actor: ManagerDashboardOverviewActorContext = {},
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
      const businessDate = await this.countsRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const range = resolveOverviewDateRange(businessDate, filters);
      const data = await this.repository.getOverview(ds.manager, validLibraryId, scopedBranchId, range);

      return {
        success: true,
        message: MANAGER_DASHBOARD_OVERVIEW_MESSAGES.LOADED,
        data,
        requestId: actor.requestId?.trim() || randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerDashboardOverviewTransactionFailedException();
    }
  }
}
