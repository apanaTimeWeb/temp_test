// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/tests/superadmin_data_import_migration.integration.test.tsx
/**
 * @file superadmin_data_import_migration.integration.test.tsx
 * @description Integration tests for honest Reading Room Data Import, Branch Selection,
 * always-visible filter bar, CSV/JSON validation, Error CSV download, and Rollback.
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_import_migration/locales/superadmin_data_import_migration_en.json';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const apiMocks = vi.hoisted(() => ({
  fetchImportOverview: vi.fn(),
  fetchImportBatches: vi.fn(),
  fetchImportMigrationLibraries: vi.fn(),
  fetchImportMigrationBranches: vi.fn(),
  runPreflightValidation: vi.fn(),
  commitImportBatch: vi.fn(),
  rollbackImportBatch: vi.fn(),
  downloadBatchErrorsCsv: vi.fn(),
  downloadAllImportErrorsCsv: vi.fn(),
}));

vi.mock('@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api', () => apiMocks);

import {
  MOCK_IMPORT_OVERVIEW,
  MOCK_IMPORT_BATCHES,
  MOCK_PREFLIGHT_RESULT,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/mocks/fixtures/superadmin_data_import_migration.fixtures';
import {
  ImportBatchRecordSchema,
  ImportOverviewResponseSchema,
  PreflightValidateSchema,
  PreflightValidationResultSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';
import { SuperadminDataImportMigrationHarness } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/tests/harness/SuperadminDataImportMigrationHarness';
import { SuperadminDataImportMigrationMain } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationMain';

function renderView() {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <SuperadminDataImportMigrationHarness>
        <SuperadminDataImportMigrationMain />
      </SuperadminDataImportMigrationHarness>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminDataImportMigration Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.fetchImportOverview.mockResolvedValue(MOCK_IMPORT_OVERVIEW);
    apiMocks.fetchImportBatches.mockResolvedValue(MOCK_IMPORT_BATCHES);
    apiMocks.fetchImportMigrationLibraries.mockResolvedValue([
      { id: 'tnt-delhi-central', name: 'Delhi Central Library', code: 'DEL-01' },
    ]);
    apiMocks.fetchImportMigrationBranches.mockResolvedValue([
      { id: 'br-delhi-main', libraryId: 'tnt-delhi-central', name: 'Main Branch', code: 'DEL-M1' },
    ]);
    apiMocks.runPreflightValidation.mockResolvedValue(MOCK_PREFLIGHT_RESULT);
    apiMocks.commitImportBatch.mockResolvedValue(MOCK_IMPORT_BATCHES[0]);
    apiMocks.rollbackImportBatch.mockResolvedValue({ success: true, batchId: 'batch-001' });
    apiMocks.downloadBatchErrorsCsv.mockResolvedValue(undefined);
    apiMocks.downloadAllImportErrorsCsv.mockResolvedValue(undefined);
  });

  it('renders honest Reading Room Import Wizard with Library + Branch selectors and CSV/JSON only', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Reading Room Data Import Wizard/i })).toBeDefined();
      expect(screen.getByLabelText('Destination Library')).toBeDefined();
      expect(screen.getByLabelText('Destination Branch')).toBeDefined();
      expect(screen.getByText(/Members & Subscriptions/i)).toBeDefined();
      expect(screen.getByText(/Seats Matrix/i)).toBeDefined();
      expect(screen.getByText(/Lockers Inventory/i)).toBeDefined();
      expect(screen.getByText(/Fee Payments & Receipts/i)).toBeDefined();
      expect(screen.queryByText(/Koha MARC21/i)).toBeNull();
      expect(screen.queryByText(/Patrons & Memberships/i)).toBeNull();
      expect(screen.queryByText(/Historical Checkouts/i)).toBeNull();
    });
  });

  it('keeps filter bar visible when there are zero migration batches', async () => {
    apiMocks.fetchImportBatches.mockResolvedValue([]);
    renderView();
    await waitFor(() => {
      expect(screen.getByText(/No Migration Batches Yet/i)).toBeDefined();
      expect(screen.getByLabelText('Filter migration batches by library')).toBeDefined();
      expect(screen.getByLabelText('Filter migration batches by status')).toBeDefined();
    });
  });

  it('renders batch history table, error CSV download, and rollback trigger', async () => {
    renderView();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Migration Batches & Rollback History/i })).toBeDefined();
      expect(screen.getByText('MIG-2026-11-20-001')).toBeDefined();
    });

    fireEvent.click(screen.getAllByTitle('Download Validation Error CSV')[0]);
    await waitFor(() => {
      expect(apiMocks.downloadBatchErrorsCsv).toHaveBeenCalledWith('batch-001', 'MIG-2026-11-20-001');
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Rollback/i })[0]);
    await waitFor(() => {
      expect(apiMocks.rollbackImportBatch).toHaveBeenCalledWith(
        'batch-001',
        expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i),
      );
    });
  });

  it('validates honest Reading Room schemas and rejects .xlsx/.mrc and legacy entities', () => {
    expect(ImportOverviewResponseSchema.safeParse(MOCK_IMPORT_OVERVIEW).success).toBe(true);
    expect(PreflightValidationResultSchema.safeParse(MOCK_PREFLIGHT_RESULT).success).toBe(true);
    expect(ImportBatchRecordSchema.safeParse(MOCK_IMPORT_BATCHES[0]).success).toBe(true);
    expect(
      PreflightValidateSchema.safeParse({
        tenantId: 't1', branchId: 'b1', entityType: 'PATRONS', duplicateStrategy: 'SKIP',
        fileName: 'old.xlsx', fileSizeBytes: 100, rows: [{ name: 'A' }],
      }).success,
    ).toBe(false);
    expect(
      PreflightValidateSchema.safeParse({
        tenantId: 't1', branchId: 'b1', entityType: 'MEMBERS', duplicateStrategy: 'SKIP',
        fileName: 'old.mrc', fileSizeBytes: 100, rows: [{ name: 'A' }],
      }).success,
    ).toBe(false);
    expect(
      PreflightValidateSchema.safeParse({
        tenantId: 't1', branchId: 'b1', entityType: 'MEMBERS', duplicateStrategy: 'SKIP',
        fileName: 'members.csv', fileSizeBytes: 100, rows: [{ name: 'A', email: 'a@b.com' }],
      }).success,
    ).toBe(true);
  });
});
