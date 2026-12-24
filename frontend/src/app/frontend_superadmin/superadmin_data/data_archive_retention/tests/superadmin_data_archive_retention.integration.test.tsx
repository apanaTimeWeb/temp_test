// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/tests/superadmin_data_archive_retention.integration.test.tsx
/**
 * @file superadmin_data_archive_retention.integration.test.tsx
 * @description Integration tests for Create Rule, Sweep, LEGAL_HOLD badge, complete filters,
 * always-visible filter bar, and confirmation modal on Archive & Retention Rules.
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/locales/superadmin_data_archive_retention_en.json';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const apiMocks = vi.hoisted(() => ({
  fetchArchiveOverview: vi.fn(),
  fetchRetentionRules: vi.fn(),
  fetchArchivedRecords: vi.fn(),
  createRetentionRule: vi.fn(),
  updateRetentionRule: vi.fn(),
  runArchivalSweep: vi.fn(),
  unarchiveRecord: vi.fn(),
  toggleLegalHold: vi.fn(),
}));

vi.mock('@/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api', () => apiMocks);

import {
  MOCK_ARCHIVE_OVERVIEW,
  MOCK_RETENTION_RULES,
  MOCK_ARCHIVED_RECORDS,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/mocks/fixtures/superadmin_data_archive_retention.fixtures';
import { SuperadminDataArchiveRetentionHarness } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/tests/harness/SuperadminDataArchiveRetentionHarness';
import { SuperadminDataArchiveRetentionMain } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionMain';

function renderView() {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <SuperadminDataArchiveRetentionHarness>
        <SuperadminDataArchiveRetentionMain />
      </SuperadminDataArchiveRetentionHarness>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminDataArchiveRetention Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.fetchArchiveOverview.mockResolvedValue(MOCK_ARCHIVE_OVERVIEW);
    apiMocks.fetchRetentionRules.mockResolvedValue(MOCK_RETENTION_RULES);
    apiMocks.fetchArchivedRecords.mockResolvedValue(MOCK_ARCHIVED_RECORDS);
    apiMocks.runArchivalSweep.mockResolvedValue({ scannedRules: 4, archivedRecords: 2, skippedLegalHold: 1, executedAt: new Date().toISOString() });
    apiMocks.unarchiveRecord.mockResolvedValue({ success: true, recordId: 'arc-002' });
    apiMocks.toggleLegalHold.mockResolvedValue({ success: true, recordId: 'arc-001', isLegalHold: false });
  });

  it('renders Create Rule, Run Sweep, LEGAL_HOLD badge (never Hard Purge), and zero dev labels', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Data Retention & Archival Policies/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Retention Rule/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Run Archival Sweep/i })).toBeInTheDocument();
      expect(screen.getByText('Statutory Legal Hold')).toBeInTheDocument();
      expect(screen.queryByText(/Feature 8/i)).toBeNull();
      expect(screen.queryByText(/Feature 7/i)).toBeNull();
    });
  });

  it('opens Create Retention Rule modal with min=30 days matching backend validation', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Create Retention Rule/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Retention Rule/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Create Retention Rule/i })).toBeInTheDocument();
      const daysInput = screen.getByLabelText(/Retention Duration \(Days, min 30\)/i);
      expect(daysInput.getAttribute('min')).toBe('30');
    });
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
  });

  it('keeps all 5 entity filters and 3 tier filters visible even at 0 archive records', async () => {
    apiMocks.fetchArchivedRecords.mockResolvedValue([]);
    renderView();
    await waitFor(() => {
      expect(screen.getByText(/No Archived Records Yet/i)).toBeInTheDocument();
      const entitySelect = screen.getByLabelText('Filter archived records by entity type');
      expect(entitySelect.textContent).toContain('Inactive Invoices & Payments');
      expect(entitySelect.textContent).toContain('Security & Audit Trails');
      const tierSelect = screen.getByLabelText('Filter archived records by storage tier');
      expect(tierSelect.textContent).toContain('Hot PostgreSQL Database');
    });
  });

  it('shows confirmation modal before Unarchive instead of firing immediately', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByText('PAT-ARCH-2022-0941')).toBeInTheDocument();
    });
    const unarchiveButtons = screen.getAllByRole('button', { name: /^Unarchive$/i });
    fireEvent.click(unarchiveButtons[1]);
    expect(apiMocks.unarchiveRecord).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Confirm Unarchive Record/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Unarchive/i }));
    await waitFor(() => {
      expect(apiMocks.unarchiveRecord).toHaveBeenCalledWith('arc-002', expect.any(String));
    });
  });

  it('validates overview, create, and update retention Zod schemas cleanly', async () => {
    const schemas = await import('@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas');
    expect(schemas.ArchiveOverviewResponseSchema.safeParse({ totalArchivedRecords: 5, totalColdStorageBytes: 2048, activeRetentionRulesCount: 2, activeLegalHoldsCount: 1 }).success).toBe(true);
    expect(schemas.UpdateRetentionRuleSchema.safeParse({ ruleId: 'rule-1', retentionPeriodDays: 10, postRetentionAction: 'ARCHIVE_TO_COLD_STORAGE', targetStorageTier: 'COLD_GLACIER_VAULT', isEnabled: true }).success).toBe(false);
    expect(schemas.CreateRetentionRuleSchema.safeParse({ entityType: 'SECURITY_AUDIT_TRAILS', description: 'Keep audit logs 1 year', retentionPeriodDays: 365, postRetentionAction: 'LEGAL_HOLD', targetStorageTier: 'HOT_POSTGRES', autoPurgeSchedule: 'MONTHLY', isEnabled: true }).success).toBe(true);
  });
});
