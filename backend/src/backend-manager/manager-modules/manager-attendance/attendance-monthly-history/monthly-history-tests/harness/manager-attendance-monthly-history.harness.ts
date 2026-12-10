// RESPONSIBILITY: Standalone test harness for manager-attendance-monthly-history (Gate 8).
// FLOW: unit tests -> manager-attendance-monthly-history.harness.ts -> seeded in-memory state

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

export function createManagerAttendanceMonthlyHistoryHarness() {
  return {
    tenantContext: Object.freeze({
      libraryId: '11111111-1111-4111-8111-111111111111',
      actorId: '22222222-2222-4222-8222-222222222222',
      roles: ['MANAGER'],
    }),
    buildMeta: (total: number, page = 1, limit = 25) => buildPaginationMeta(total, page, limit),
  };
}
