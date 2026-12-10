// RESPONSIBILITY: Pure TypeScript contracts for libraries-overview (Rule 4).
// FLOW: SuperadminLibrariesOverviewCommandResponseDto | SuperadminLibrariesOverviewLibraryDetailResponseDto | superadmin-libraries-overview-rag.mapper.ts | superadmin-libraries-overview-read-model.domain.ts -> superadmin-libraries-overview-types.ts

/**
 * Canonical UI lifecycle status for a library tenant.
 */
export type SuperadminLibraryLifecycleStatus = 'Active' | 'Trial' | 'Suspended' | 'Maintenance';

/**
 * Pure domain representation of a library tenant record for directory and detail views.
 */
export interface LibraryOverviewDomainRecord {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly city: string;
  readonly location: string;
  readonly owner: string;
  readonly email: string;
  readonly phone: string;
  readonly gstNumber: string;
  readonly status: SuperadminLibraryLifecycleStatus;
  readonly plan: string;
  readonly branches: number;
  readonly students: number;
  readonly adminPanelEnabled: boolean;
  readonly managerModules: Readonly<Record<string, boolean>>;
  readonly revision: number;
}
