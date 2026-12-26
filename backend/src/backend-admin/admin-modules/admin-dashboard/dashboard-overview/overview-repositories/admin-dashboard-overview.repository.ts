// RESPONSIBILITY: Thin facade repository delegating read-only dashboard overview and branch summary queries.
// FLOW: AdminDashboardOverviewService -> AdminDashboardOverviewRepository -> read.repository.ts

import { Injectable } from '@nestjs/common';

import {
  queryAdminDashboardBranchSummary,
  queryAdminDashboardOverview,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';
import type {
  AdminDashboardBranchSummaryResult,
  DashboardWindowOptions,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

export type { DashboardWindowOptions };

/**
 * [Scope: TENANT_DB] Thin facade over concern-split read repository.
 */
@Injectable()
export class AdminDashboardOverviewRepository {
  getOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    opts?: DashboardWindowOptions,
    actorId?: string,
  ): Promise<AdminDashboardOverviewDomain> {
    return queryAdminDashboardOverview(manager, libraryId, branchId, opts, actorId);
  }

  getBranchSummary(
    manager: EntityManager,
    libraryId: string,
    opts: DashboardWindowOptions = { range: 'this_month' },
    branchId?: string,
  ): Promise<AdminDashboardBranchSummaryResult> {
    return queryAdminDashboardBranchSummary(manager, libraryId, opts, branchId);
  }
}
