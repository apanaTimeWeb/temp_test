import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';

export const MANAGER_FINANCE_TRUST_SCORES_SCENARIOS = {
  empty: [] as TrustScoreStudentRecord[],
  populated: [
    {
      rank: 1,
      studentName: 'Aarav Sharma',
      smartId: 'LIB-1001',
      shift: 'Morning',
      trustScore: 96,
      totalPromises: 5,
      timesChanged: 0,
      fulfilledCount: 5,
      badge: 'Gold',
    },
  ] satisfies TrustScoreStudentRecord[],
  backendDomainRows: [
    {
      id: 'ts-1',
      branchId: 'br-1',
      memberId: 'mem-1',
      smartId: 'LIB-1030',
      studentName: 'Rohan Gupta',
      phone: '9876500030',
      trustScore: 88,
      totalPromises: 4,
      timesChanged: 1,
      fulfilledCount: 3,
      badge: 'Silver',
    },
  ],
} as const;
