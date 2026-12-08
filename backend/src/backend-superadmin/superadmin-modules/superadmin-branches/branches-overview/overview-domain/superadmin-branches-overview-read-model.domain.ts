// RESPONSIBILITY: Pure read-model KPI projections for branches-overview (Rule 82A & Rule 89).
// FLOW: Query services -> superadmin-branches-overview-read-model.domain.ts -> KPI summary aggregates.

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export interface BranchesOverviewKpiSummary {
  readonly totalBranches: number;
  readonly activeBranches: number;
  readonly suspendedBranches: number;
  readonly closedBranches: number;
  readonly totalCapacitySeats: number;
}

export function buildBranchesOverviewKpiSummary(
  branches: readonly BranchOverviewDomainRecord[],
): BranchesOverviewKpiSummary {
  let activeBranches = 0;
  let suspendedBranches = 0;
  let closedBranches = 0;
  let totalCapacitySeats = 0;
  for (const b of branches) {
    if (b.status === 'active') activeBranches++;
    else if (b.status === 'suspended') suspendedBranches++;
    else if (b.status === 'closed') closedBranches++;
    totalCapacitySeats += b.capacity;
  }
  return Object.freeze({
    totalBranches: branches.length,
    activeBranches,
    suspendedBranches,
    closedBranches,
    totalCapacitySeats,
  });
}
