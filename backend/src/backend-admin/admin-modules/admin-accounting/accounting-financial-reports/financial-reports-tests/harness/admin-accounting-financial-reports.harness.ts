// RESPONSIBILITY: Standalone test harness for admin-accounting-financial-reports (Gate 8).
// FLOW: unit tests -> admin-accounting-financial-reports.harness.ts -> seeded in-memory state

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

export function createAdminAccountingFinancialReportsHarness() {
  return {
    tenantContext: Object.freeze({
      libraryId: '11111111-1111-4111-8111-111111111111',
      actorId: '22222222-2222-4222-8222-222222222222',
      roles: ['ADMIN'],
    }),
    buildMeta: (total: number, page = 1, limit = 25) => buildPaginationMeta(total, page, limit),
  };
}
