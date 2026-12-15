// RESPONSIBILITY: Service serving aggregated admin dashboard overview KPIs.
// FLOW: AdminDashboardOverviewQueryController -> AdminDashboardOverviewService -> DataSource | AdminDashboardOverviewRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  AdminDashboardOverviewDatabaseUnavailableException,
  AdminDashboardOverviewTransactionFailedException,
  AdminDashboardOverviewValidationException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions.js';
import { AdminDashboardOverviewRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-dashboard-overview.service implementation.
 */
@Injectable()
export class AdminDashboardOverviewService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminDashboardOverviewRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminDashboardOverviewValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminDashboardOverviewDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes getOverview operation.
   * @returns Promise resolving to the operation result.
   */
  async getOverview(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminDashboardOverviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const overview = await this.repository.getOverview(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.DASHBOARD_OVERVIEW_RETRIEVED', data: overview, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminDashboardOverviewTransactionFailedException();
    }
  }

  /**
   * @description Executes getBranchSummary operation owned by dashboard-overview.
   */
  async getBranchSummary(
    libraryId?: string,
    range?: string,
    branchId?: string,
  ): Promise<
    ApiSuccess<{
      branchSummary: Array<{
        branchId: string;
        branchName: string;
        activeMembers: number;
        occupiedSeats: number;
        totalSeats: number;
        revenueMinor: string;
      }>;
    }>
  > {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safeRange = range === 'last3Months' || range === 'thisYear' ? range : 'thisMonth';
    const ds = this.assertDb();
    try {
      const branchSummary = await this.repository.getBranchSummary(ds.manager, validLibraryId, safeRange, validBranchId);
      return {
        success: true,
        message: 'ADMIN.DASHBOARD_BRANCH_SUMMARY_RETRIEVED',
        data: { branchSummary },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminDashboardOverviewTransactionFailedException();
    }
  }
}
