// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/tests/superadmin_data_archive_retention.integration.test.tsx
/**
 * @file superadmin_data_archive_retention.integration.test.tsx
 * @description Integration tests for Data Retention Policies (Feature 8)
 * and Cold Storage Archive Catalog (Feature 7).
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/locales/superadmin_data_archive_retention_en.json';
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api', async () => {
  const fixtures = await import('@/app/frontend_superadmin/superadmin_data/data_archive_retention/mocks/fixtures/superadmin_data_archive_retention.fixtures');
  return {
    fetchArchiveOverview: vi.fn(async () => fixtures.MOCK_ARCHIVE_OVERVIEW),
    fetchRetentionRules: vi.fn(async () => fixtures.MOCK_RETENTION_RULES),
    fetchArchivedRecords: vi.fn(async () => fixtures.MOCK_ARCHIVED_RECORDS),
    updateRetentionRule: vi.fn(),
    unarchiveRecord: vi.fn(),
    toggleLegalHold: vi.fn(),
  };
});

import { SuperadminDataArchiveRetentionHarness } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/tests/harness/SuperadminDataArchiveRetentionHarness';
import { SuperadminDataArchiveRetentionMain } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionMain';

describe('SuperadminDataArchiveRetention Integration Tests', () => {
  it('renders Data Retention & Auto-Purge Policies table (Feature 8)', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataArchiveRetentionHarness>
          <SuperadminDataArchiveRetentionMain />
        </SuperadminDataArchiveRetentionHarness>
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Data Retention & Auto-Purge Policies/i })
      ).toBeInTheDocument();
      expect(screen.getAllByText('CLOSED_PATRONS').length).toBeGreaterThan(0);
    });
  });

  it('renders Cold Storage Data Archive Catalog (Feature 7)', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataArchiveRetentionHarness>
          <SuperadminDataArchiveRetentionMain />
        </SuperadminDataArchiveRetentionHarness>
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Cold Storage Data Archive Catalog/i })
      ).toBeInTheDocument();
      expect(screen.getByText('PAT-ARCH-2022-0941')).toBeInTheDocument();
      expect(screen.getByText(/Legal Hold Active/i)).toBeInTheDocument();
    });
  });

  it('validates overview, rule, and archive record Zod schemas cleanly', async () => {
    const schemas = await import('@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas');
    expect(
      schemas.ArchiveOverviewResponseSchema.safeParse({
        totalArchivedRecords: 5,
        totalColdStorageBytes: 2048,
        activeRetentionRulesCount: 2,
        activeLegalHoldsCount: 1,
      }).success
    ).toBe(true);
    expect(
      schemas.UpdateRetentionRuleSchema.safeParse({
        ruleId: 'rule-1',
        retentionPeriodDays: 10,
        postRetentionAction: 'ARCHIVE_TO_COLD_STORAGE',
        targetStorageTier: 'COLD_GLACIER_VAULT',
        isEnabled: true,
      }).success
    ).toBe(false);
  });
});
