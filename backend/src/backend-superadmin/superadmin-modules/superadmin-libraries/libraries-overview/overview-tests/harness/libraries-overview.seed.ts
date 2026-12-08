// RESPONSIBILITY: Deterministic idempotent seed dataset for libraries-overview (Rule 55 & Section 20).
// FLOW: Standalone harness -> libraries-overview.seed.ts -> fixed UUID library records.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

export const LIBRARIES_OVERVIEW_DETERMINISTIC_SEEDS: readonly LibraryOverviewDomainRecord[] = Object.freeze([
  {
    id: '33333333-3333-4333-8333-333333333301',
    name: 'Central Study Hub',
    code: 'CENTRAL01',
    city: 'Jaipur',
    location: 'Jaipur, RJ',
    owner: 'Aarav Sharma',
    email: 'aarav@centralstudy.example',
    phone: '+91 9876543210',
    gstNumber: '08ABCDE1234F1Z5',
    status: 'Active',
    plan: 'Professional',
    branches: 2,
    students: 450,
    adminPanelEnabled: true,
    managerModules: { attendance: true, seats_matrix: true, fee_collection: true },
    revision: 0,
  },
]);
