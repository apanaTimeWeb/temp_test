// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/tests/superadmin_data_import_migration.integration.test.tsx
/**
 * @file superadmin_data_import_migration.integration.test.tsx
 * @description Integration tests for Import Management (Feature 9),
 * Validation (Feature 10), and History & Rollback (Feature 11).
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_import_migration/locales/superadmin_data_import_migration_en.json';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
  MOCK_IMPORT_OVERVIEW,
  MOCK_IMPORT_BATCHES,
  MOCK_PREFLIGHT_RESULT,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/mocks/fixtures/superadmin_data_import_migration.fixtures';
import {
  ImportBatchRecordSchema,
  ImportOverviewResponseSchema,
  PreflightValidationResultSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';

const mockRollback = vi.fn().mockResolvedValue({ success: true, batchId: 'batch-001' });
const mockDownloadBatchCsv = vi.fn().mockResolvedValue(undefined);
const mockDownloadAllCsv = vi.fn().mockResolvedValue(undefined);

vi.mock(
  '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api',
  () => ({
    fetchImportOverview: vi.fn().mockResolvedValue(MOCK_IMPORT_OVERVIEW),
    fetchImportBatches: vi.fn().mockResolvedValue(MOCK_IMPORT_BATCHES),
    fetchImportMigrationLibraries: vi.fn().mockResolvedValue([
      { id: 'tnt-delhi-central', name: 'Delhi Central Library', code: 'DEL-01' },
    ]),
    runPreflightValidation: vi.fn().mockResolvedValue(MOCK_PREFLIGHT_RESULT),
    commitImportBatch: vi.fn().mockResolvedValue(MOCK_IMPORT_BATCHES[0]),
    rollbackImportBatch: (...args: unknown[]) => mockRollback(...args),
    downloadBatchErrorsCsv: (...args: unknown[]) => mockDownloadBatchCsv(...args),
    downloadAllImportErrorsCsv: (...args: unknown[]) => mockDownloadAllCsv(...args),
  }),
);

import { SuperadminDataImportMigrationHarness } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/tests/harness/SuperadminDataImportMigrationHarness';
import { SuperadminDataImportMigrationMain } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationMain';

describe('SuperadminDataImportMigration Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Overview metrics and Migration Ingestion Wizard (Feature 9)', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataImportMigrationHarness>
          <SuperadminDataImportMigrationMain />
        </SuperadminDataImportMigrationHarness>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Library Migration Ingestion Wizard/i }),
      ).toBeDefined();
      expect(screen.getByText(/Total Batches Run/i)).toBeDefined();
      expect(screen.getByText('894,210')).toBeDefined();
      expect(screen.getByText(/Run Pre-flight Dry Run/i)).toBeDefined();
      expect(screen.getByLabelText('Destination Library Tenant')).toBeDefined();
    });
  });

  it('renders Migration Batches table, filters, and authenticated Error CSV / Rollback actions (Feature 11)', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataImportMigrationHarness>
          <SuperadminDataImportMigrationMain />
        </SuperadminDataImportMigrationHarness>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Migration Batches & Rollback History/i }),
      ).toBeDefined();
      expect(screen.getByText('MIG-2026-11-20-001')).toBeDefined();
      expect(screen.getByLabelText('Filter migration batches by library')).toBeDefined();
      expect(screen.getByLabelText('Filter migration batches by status')).toBeDefined();
    });

    const downloadButtons = screen.getAllByTitle('Download Validation Error CSV');
    fireEvent.click(downloadButtons[0]);
    await waitFor(() => {
      expect(mockDownloadBatchCsv).toHaveBeenCalledWith('batch-001', 'MIG-2026-11-20-001');
    });

    const rollbackButtons = screen.getAllByRole('button', { name: /Rollback/i });
    fireEvent.click(rollbackButtons[0]);
    await waitFor(() => {
      expect(mockRollback).toHaveBeenCalledWith(
        'batch-001',
        expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i),
      );
    });
  });

  it('validates overview, preflight, and batch response payloads with Zod schemas', () => {
    expect(ImportOverviewResponseSchema.safeParse(MOCK_IMPORT_OVERVIEW).success).toBe(true);
    expect(PreflightValidationResultSchema.safeParse(MOCK_PREFLIGHT_RESULT).success).toBe(true);
    expect(ImportBatchRecordSchema.safeParse(MOCK_IMPORT_BATCHES[0]).success).toBe(true);
  });
});
