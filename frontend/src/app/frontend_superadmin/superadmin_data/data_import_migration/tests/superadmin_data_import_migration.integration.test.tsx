// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/tests/superadmin_data_import_migration.integration.test.tsx
/**
 * @file superadmin_data_import_migration.integration.test.tsx
 * @description Integration tests for Import Management (Feature 9),
 * Validation (Feature 10), and History & Rollback (Feature 11).
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import {
  MOCK_IMPORT_OVERVIEW,
  MOCK_IMPORT_BATCHES,
  MOCK_PREFLIGHT_RESULT,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/mocks/fixtures/superadmin_data_import_migration.fixtures';

vi.mock(
  '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api',
  () => ({
    fetchImportOverview: vi.fn().mockResolvedValue(MOCK_IMPORT_OVERVIEW),
    fetchImportBatches: vi.fn().mockResolvedValue(MOCK_IMPORT_BATCHES),
    fetchImportMigrationLibraries: vi.fn().mockResolvedValue([]),
    runPreflightValidation: vi.fn().mockResolvedValue(MOCK_PREFLIGHT_RESULT),
    commitImportBatch: vi.fn().mockResolvedValue(MOCK_IMPORT_BATCHES[0]),
    rollbackImportBatch: vi.fn().mockResolvedValue({ success: true, batchId: 'batch-1' }),
  })
);

import { SuperadminDataImportMigrationHarness } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/tests/harness/SuperadminDataImportMigrationHarness';
import { SuperadminDataImportMigrationMain } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationMain';

describe('SuperadminDataImportMigration Integration Tests', () => {
  it('renders Migration Ingestion Wizard (Feature 9)', async () => {
    render(
      <SuperadminDataImportMigrationHarness>
        <SuperadminDataImportMigrationMain />
      </SuperadminDataImportMigrationHarness>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Library Migration Ingestion Wizard/i })
      ).toBeDefined();
      expect(screen.getByText(/Run Pre-flight Dry Run/i)).toBeDefined();
      expect(screen.getByText(/Destination Library Tenant/i)).toBeDefined();
    });
  });

  it('renders Migration Batches & Rollback History table (Feature 11)', async () => {
    render(
      <SuperadminDataImportMigrationHarness>
        <SuperadminDataImportMigrationMain />
      </SuperadminDataImportMigrationHarness>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Migration Batches & Rollback History/i })
      ).toBeDefined();
      expect(screen.getByText('MIG-2026-11-20-001')).toBeDefined();
      expect(screen.getAllByText('Completed').length).toBeGreaterThan(0);
    });
  });
});
