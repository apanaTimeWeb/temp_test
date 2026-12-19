// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/tests/superadmin_data_restore_operations.integration.test.tsx
/**
 * @file superadmin_data_restore_operations.integration.test.tsx
 * @description Integration tests for Restore Operations, Checksum Verification, Tenant Isolation, and Sandbox Drills.
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/locales/superadmin_data_restore_operations_en.json';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
  MOCK_SNAPSHOTS,
  MOCK_DRILL_HISTORY,
  MOCK_RESTORE_OVERVIEW,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/mocks/fixtures/superadmin_data_restore_operations.fixtures';
import {
  BackupSnapshotRecordSchema,
  RestoreDrillRecordSchema,
  RestoreOperationsOverviewSchema,
  VerifyChecksumResponseSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/schemas/superadmin_data_restore_operations.schemas';

const mockTriggerDrill = vi.fn().mockResolvedValue(MOCK_DRILL_HISTORY[0]);
const mockVerifyChecksum = vi.fn().mockResolvedValue({
  snapshotId: 'snap-2026-002',
  verified: true,
  status: 'VERIFIED',
});

vi.mock(
  '@/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api',
  () => ({
    fetchRestoreOverview: vi.fn().mockResolvedValue(MOCK_RESTORE_OVERVIEW),
    fetchBackupSnapshots: vi.fn().mockResolvedValue([
      ...MOCK_SNAPSHOTS,
      {
        ...MOCK_SNAPSHOTS[0],
        id: 'snap-untested-1',
        snapshotNumber: 'SNP-2026-11-21-UNTESTED',
        verificationStatus: 'UNTESTED',
      },
    ]),
    fetchDrillHistory: vi.fn().mockResolvedValue(MOCK_DRILL_HISTORY),
    executeRestore: vi.fn().mockResolvedValue({
      restoreJobId: 'rst-job-1',
      snapshotId: 'snap-1',
      status: 'PENDING_VERIFICATION',
      startedAt: '2026-11-20T00:00:00Z',
      estimatedCompletionAt: '2026-11-20T00:15:00Z',
      sandboxIsolationVerified: true,
      auditLogId: 'audit-1',
    }),
    triggerSandboxDrill: (...args: unknown[]) => mockTriggerDrill(...args),
    verifySnapshotChecksum: (...args: unknown[]) => mockVerifyChecksum(...args),
  }),
);

import { SuperadminDataRestoreOperationsHarness } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/tests/harness/SuperadminDataRestoreOperationsHarness';
import { SuperadminDataRestoreOperationsMain } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsMain';

describe('SuperadminDataRestoreOperations Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Overview metrics and Multi-Tenant Isolation Assurance banner', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataRestoreOperationsHarness>
          <SuperadminDataRestoreOperationsMain />
        </SuperadminDataRestoreOperationsHarness>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Multi-Tenant Isolation Assurance \(Zero-Bleed Law\)/i),
      ).toBeDefined();
      expect(screen.getByText(/Total Snapshots Available/i)).toBeDefined();
      expect(screen.getByText(/Checksum Verified/i)).toBeDefined();
    });
  });

  it('triggers Sandbox Restore Drill on click', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataRestoreOperationsHarness>
          <SuperadminDataRestoreOperationsMain />
        </SuperadminDataRestoreOperationsHarness>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Automated Restore Verification & Sandbox Drills/i),
      ).toBeDefined();
      expect(screen.getByText(/Trigger Disaster Drill/i)).toBeDefined();
    });

    fireEvent.click(screen.getByRole('button', { name: /Trigger Disaster Drill/i }));
    await waitFor(() => {
      expect(mockTriggerDrill).toHaveBeenCalledTimes(1);
    });
  });

  it('verifies snapshot checksum and opens double-verification restore modal', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataRestoreOperationsHarness>
          <SuperadminDataRestoreOperationsMain />
        </SuperadminDataRestoreOperationsHarness>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Backup Snapshot History Catalog/i),
      ).toBeDefined();
      expect(screen.getByText('SNP-2026-11-20-001')).toBeDefined();
      expect(screen.getAllByRole('button', { name: /Verify Checksum/i }).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Verify Checksum/i })[0]);
    await waitFor(() => {
      expect(mockVerifyChecksum).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Restore/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Authorize Point-in-Time Restore/i })).toBeDefined();
      expect(screen.getByText(/CONFIRM-RESTORE/i)).toBeDefined();
    });
  });

  it('validates restore overview, snapshot, drill, and checksum payloads via Zod', () => {
    expect(RestoreOperationsOverviewSchema.safeParse(MOCK_RESTORE_OVERVIEW).success).toBe(true);
    expect(BackupSnapshotRecordSchema.safeParse(MOCK_SNAPSHOTS[0]).success).toBe(true);
    expect(RestoreDrillRecordSchema.safeParse(MOCK_DRILL_HISTORY[0]).success).toBe(true);
    expect(
      VerifyChecksumResponseSchema.safeParse({
        snapshotId: 'snap-1',
        verified: true,
        status: 'VERIFIED',
      }).success,
    ).toBe(true);
  });
});
