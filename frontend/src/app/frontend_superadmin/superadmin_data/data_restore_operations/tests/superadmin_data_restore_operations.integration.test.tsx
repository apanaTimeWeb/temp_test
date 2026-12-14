// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/tests/superadmin_data_restore_operations.integration.test.tsx
/**
 * @file superadmin_data_restore_operations.integration.test.tsx
 * @description Integration tests for Restore Operations, Tenant Isolation, and Sandbox Drills.
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import {
  MOCK_SNAPSHOTS,
  MOCK_DRILL_HISTORY,
  MOCK_RESTORE_OVERVIEW,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/mocks/fixtures/superadmin_data_restore_operations.fixtures';

vi.mock(
  '@/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api',
  () => ({
    fetchRestoreOverview: vi.fn().mockResolvedValue(MOCK_RESTORE_OVERVIEW),
    fetchBackupSnapshots: vi.fn().mockResolvedValue(MOCK_SNAPSHOTS),
    fetchDrillHistory: vi.fn().mockResolvedValue(MOCK_DRILL_HISTORY),
    executeRestore: vi.fn().mockResolvedValue({
      restoreJobId: 'rst-job-1',
      snapshotId: 'snap-1',
      status: 'QUEUED',
      startedAt: '2026-11-20T00:00:00Z',
      estimatedCompletionAt: '2026-11-20T00:15:00Z',
      sandboxIsolationVerified: true,
      auditLogId: 'audit-1',
    }),
    triggerSandboxDrill: vi.fn().mockResolvedValue(MOCK_DRILL_HISTORY[0]),
  })
);

import { SuperadminDataRestoreOperationsHarness } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/tests/harness/SuperadminDataRestoreOperationsHarness';
import { SuperadminDataRestoreOperationsMain } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsMain';

describe('SuperadminDataRestoreOperations Integration Tests', () => {
  it('renders Multi-Tenant Isolation Assurance banner with zero-bleed law', async () => {
    render(
      <SuperadminDataRestoreOperationsHarness>
        <SuperadminDataRestoreOperationsMain />
      </SuperadminDataRestoreOperationsHarness>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Multi-Tenant Isolation Assurance \(Zero-Bleed Law\)/i)
      ).toBeDefined();
    });
  });

  it('renders Sandbox Restore Testing & Automated Disaster Recovery Verification Card', async () => {
    render(
      <SuperadminDataRestoreOperationsHarness>
        <SuperadminDataRestoreOperationsMain />
      </SuperadminDataRestoreOperationsHarness>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Automated Restore Verification & Sandbox Drills/i)
      ).toBeDefined();
      expect(screen.getByText(/Trigger Disaster Drill/i)).toBeDefined();
    });
  });

  it('renders Snapshot catalog table with snapshot records', async () => {
    render(
      <SuperadminDataRestoreOperationsHarness>
        <SuperadminDataRestoreOperationsMain />
      </SuperadminDataRestoreOperationsHarness>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Backup Snapshot History Catalog/i)
      ).toBeDefined();
      expect(screen.getByText('SNP-2026-11-20-001')).toBeDefined();
    });
  });

  it('opens double-verification restore modal when Restore is clicked', async () => {
    render(
      <SuperadminDataRestoreOperationsHarness>
        <SuperadminDataRestoreOperationsMain />
      </SuperadminDataRestoreOperationsHarness>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Restore').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByText('Restore')[0]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Authorize Point-in-Time Restore/i })).toBeDefined();
      expect(screen.getByText(/CONFIRM-RESTORE/i)).toBeDefined();
    });
  });
});
