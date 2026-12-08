// RESPONSIBILITY: Deterministic idempotent seed dataset for branches-overview (Rule 55 & Section 20).
// FLOW: Standalone harness -> branches-overview.seed.ts -> fixed UUID branch records.

import type { BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export const BRANCHES_OVERVIEW_DETERMINISTIC_SEEDS: readonly BranchOverviewDomainRecord[] = Object.freeze([
  {
    id: '66666666-6666-4666-8666-666666666601',
    libraryId: '33333333-3333-4333-8333-333333333301',
    code: 'BR-DEL-01',
    name: 'Connaught Place Reading Hall',
    city: 'New Delhi',
    address: 'Block A, Connaught Place',
    capacity: 250,
    shiftsCount: 3,
    managerName: 'Vikram Mehta',
    managerEmail: 'vikram@libraryos.example',
    managerPhone: '+91 9876543210',
    status: 'active',
    allowedModules: { catalog: true, circulation: true, seats: true, fees: true },
    outstandingBooks: 0,
    memberDuesMinor: '0',
    revision: 0,
  },
]);
