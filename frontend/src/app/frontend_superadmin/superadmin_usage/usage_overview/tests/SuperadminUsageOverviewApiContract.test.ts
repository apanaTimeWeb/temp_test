// RESPONSIBILITY: Verify usage_overview strict 1:1 URL config and Zod schemas.
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_USAGE_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';
import { UsageOverviewListEnvelopeSchema, UsageOverviewSummaryEnvelopeSchema } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/schemas/SuperadminUsageOverviewSchema';

describe('usage_overview API contract and Zod schemas', () => {
  it('enforces 1:1 /api/v1/superadmin/usage/overview endpoints', () => {
    expect(SUPERADMIN_USAGE_OVERVIEW_API.list).toBe('/api/v1/superadmin/usage/overview');
    expect(SUPERADMIN_USAGE_OVERVIEW_API.summary).toBe('/api/v1/superadmin/usage/overview/summary');
    expect(SUPERADMIN_USAGE_OVERVIEW_API.detail('lib-1')).toBe('/api/v1/superadmin/usage/overview/libraries/lib-1');
  });

  it('validates summary and list envelopes with Zod', () => {
    const summaryParsed = UsageOverviewSummaryEnvelopeSchema.parse({
      summary: {
        totalLibraries: 2,
        totalBranchesUsed: 9,
        totalBranchesLimit: 12,
        totalStorageGbUsed: 4.5,
        totalStorageGbLimit: 20,
      },
    });
    expect(summaryParsed.summary.totalLibraries).toBe(2);

    const listParsed = UsageOverviewListEnvelopeSchema.parse({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
    });
    expect(listParsed.total).toBe(0);
  });
});
