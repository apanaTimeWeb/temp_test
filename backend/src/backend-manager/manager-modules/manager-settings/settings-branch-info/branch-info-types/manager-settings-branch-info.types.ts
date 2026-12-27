// RESPONSIBILITY: Internal actor and SQL row types for manager branch info.
// FLOW: controllers | services | repositories | mappers -> manager-settings-branch-info.types.ts

export interface ManagerBranchInfoActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerBranchInfoRow {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly branchCode: string;
  readonly city: string;
  readonly address: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly libraryLogo?: string | null;
  readonly managerName: string | null;
  readonly timingLabel: string | null;
  readonly workingHours?: string | null;
  readonly weeklyHolidays?: string | null;
  readonly totalCapacity: number;
  readonly liveSeatsCount?: number | null;
  readonly totalFloors: number;
  readonly shiftsCount?: number | null;
  readonly establishmentDate?: string | null;
  readonly profileCreatedDate?: string | null;
  readonly lastUpdatedDate?: string | null;
  readonly timezone?: string | null;
  readonly libraryType: string | null;
  readonly supportPhone: string | null;
  readonly supportEmail: string | null;
  readonly wifiSsid: string | null;
  readonly wifiPassword: string | null;
  readonly wifiSecurity: string | null;
  readonly wifiFrequency: string | null;
  readonly wifiInstructions: string | null;
  readonly status: string;
}
