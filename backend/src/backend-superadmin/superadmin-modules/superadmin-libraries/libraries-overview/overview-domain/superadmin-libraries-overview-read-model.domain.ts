// RESPONSIBILITY: Pure read-model KPI projections for libraries-overview (Rule 82A & Rule 89).
// FLOW: Query services -> superadmin-libraries-overview-read-model.domain.ts -> KPI summary aggregates.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

export interface LibrariesOverviewKpiSummary {
  readonly totalLibraries: number;
  readonly activeLibraries: number;
  readonly trialLibraries: number;
  readonly suspendedLibraries: number;
  readonly totalBranches: number;
  readonly totalStudents: number;
}

export function buildLibrariesOverviewKpiSummary(
  libraries: readonly LibraryOverviewDomainRecord[],
): LibrariesOverviewKpiSummary {
  let activeLibraries = 0;
  let trialLibraries = 0;
  let suspendedLibraries = 0;
  let totalBranches = 0;
  let totalStudents = 0;
  for (const lib of libraries) {
    if (lib.status === 'Active') activeLibraries++;
    else if (lib.status === 'Trial') trialLibraries++;
    else if (lib.status === 'Suspended') suspendedLibraries++;
    totalBranches += lib.branches;
    totalStudents += lib.students;
  }
  return Object.freeze({
    totalLibraries: libraries.length,
    activeLibraries,
    trialLibraries,
    suspendedLibraries,
    totalBranches,
    totalStudents,
  });
}
