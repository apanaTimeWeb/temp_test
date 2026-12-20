// RESPONSIBILITY: Thin facade repository delegating read-only dashboard reports aggregation queries.
// FLOW: AdminDashboardReportsService -> AdminDashboardReportsRepository -> read.repository.ts

import { Injectable } from '@nestjs/common';

import { queryAdminDashboardReports } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports-read.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminDashboardReportRange,
  AdminDashboardReportsDomain,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

/**
 * [Scope: TENANT_DB] Thin facade over concern-split read repository.
 */
@Injectable()
export class AdminDashboardReportsRepository {
  getReports(
    manager: EntityManager,
    libraryId: string,
    range: AdminDashboardReportRange,
    branchId?: string,
  ): Promise<AdminDashboardReportsDomain> {
    return queryAdminDashboardReports(manager, libraryId, range, branchId);
  }
}
