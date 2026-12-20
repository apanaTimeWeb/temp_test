// RESPONSIBILITY: Deterministic offline seed dataset for analytics-platform-reports standalone harness (Gate 8, Rule 0G-B).
// FLOW: analytics-platform-reports.harness.ts -> analytics-platform-reports.seed.ts

export interface PlatformReportsSeedDataset {
  readonly actorId: string;
  readonly libraryId: string;
  readonly activeCount: number;
  readonly churnedCount: number;
  readonly totalCount: number;
  readonly totalBranches: number;
}

export const ANALYTICS_PLATFORM_REPORTS_SEED_DATA: PlatformReportsSeedDataset = {
  actorId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  libraryId: '11111111-1111-4111-8111-111111111111',
  activeCount: 8,
  churnedCount: 2,
  totalCount: 10,
  totalBranches: 15,
};
