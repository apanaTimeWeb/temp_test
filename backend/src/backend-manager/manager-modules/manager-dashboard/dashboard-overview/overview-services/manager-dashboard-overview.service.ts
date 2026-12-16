// RESPONSIBILITY: Service orchestrating manager dashboard overview with tenant/branch validation and standardized envelope.
// FLOW: ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewService -> DataSource | ManagerDashboardOverviewRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerDashboardOverviewDatabaseUnavailableException,
  ManagerDashboardOverviewTransactionFailedException,
  ManagerDashboardOverviewValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions.js';
import { ManagerDashboardOverviewRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDashboardOverviewDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-dashboard-overview.service implementation.
 */
@Injectable()
export class ManagerDashboardOverviewService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerDashboardOverviewRepository,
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

  async getOverview(
    libraryId?: string,
    branchId?: string,
    filters?: { timeRange?: string; startDate?: string; endDate?: string },
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.getOverview(ds.manager, validLibraryId, validBranchId, filters);
      return {
        success: true,
        message: 'MANAGER.DASHBOARD_OVERVIEW_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerDashboardOverviewTransactionFailedException();
    }
  }
}
