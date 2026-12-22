// RESPONSIBILITY: Internal TypeScript contracts for dashboard reports actor scope and date bounds.
// FLOW: controllers | services | repositories | mappers -> manager-dashboard-reports.types.ts

export interface ManagerDashboardReportsActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerDashboardReportsDateWindow {
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface ManagerDashboardReportsResolvedBounds {
  readonly startDate: string;
  readonly endDate: string;
  readonly businessDate: string;
}
