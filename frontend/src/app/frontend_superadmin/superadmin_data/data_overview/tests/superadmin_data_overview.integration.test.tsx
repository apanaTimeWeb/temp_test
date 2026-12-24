// tests/superadmin_data_overview.integration.test.tsx
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_overview/locales/superadmin_data_overview_en.json';
import { SuperadminDataOverviewMain } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewMain';
import {
  MOCK_SUPERADMIN_DATA_OVERVIEW_METRICS,
  MOCK_SUPERADMIN_DATA_OVERVIEW_RPO_RTO,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/mocks/fixtures/superadmin_data_overview.fixtures';
import {
  SuperadminDataOverviewActivityItemSchema,
  SuperadminDataOverviewMetricsSchema,
  SuperadminDataOverviewRpoRtoSchema,
  SuperadminDataOverviewStorageCategorySchema,
  SuperadminQuickBackupResponseSchema,
  SuperadminRestoreDrillResponseSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';

const mockApiCalls = vi.fn();

// Mock apiFetch
vi.mock('@/lib/api', () => ({
  createIdempotencyKey: () => '11111111-1111-4111-8111-111111111111',
  apiFetch: vi.fn(async (endpoint: string, init?: RequestInit) => {
    mockApiCalls(endpoint, init?.method ?? 'GET');
    if (endpoint.includes('metrics')) {
      return MOCK_SUPERADMIN_DATA_OVERVIEW_METRICS;
    }
    if (endpoint.includes('rpo-rto-status')) {
      return MOCK_SUPERADMIN_DATA_OVERVIEW_RPO_RTO;
    }
    if (endpoint.includes('recent-activity')) {
      return [
        {
          id: 'test-1',
          timestamp: '2026-12-13T10:00:00.000Z',
          type: 'BACKUP',
          title: 'Automated Snapshot',
          details: 'Cluster encrypted',
          tenantName: 'Platform Global',
          status: 'SUCCESS',
          durationSeconds: 120,
        },
        {
          id: 'test-2',
          timestamp: '2026-12-13T09:00:00.000Z',
          type: 'RESTORE',
          title: 'Sandbox Verification Drill',
          details: 'Verified 24 relations',
          tenantName: 'Platform Global',
          status: 'SUCCESS',
          durationSeconds: 15,
        },
      ];
    }
    if (endpoint.includes('storage-breakdown')) {
      return [{ category: 'PostgreSQL DB', sizeGb: 200, percentage: 50, variant: 'primary' }];
    }
    if (endpoint.includes('quick-backup')) {
      return { id: 'snap-123', snapshotId: 'snap-123', status: 'QUEUED' };
    }
    if (endpoint.includes('restore-drill')) {
      return {
        drillId: 'drill-1',
        snapshotId: 'snap-123',
        status: 'COMPLETED',
        checksumVerified: true,
        durationMs: 18,
        tablesVerified: 42,
      };
    }
    return { success: true, data: {}, message: 'OK' };
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('SuperadminDataOverviewMain Integration Tests', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
  });

  it('renders DR readiness score, RPO/RTO compliance, storage breakdown, and filterable activity feed', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <QueryClientProvider client={queryClient}>
          <SuperadminDataOverviewMain />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/DR Readiness Score/i)).toBeDefined();
      expect(screen.getByText(/Recovery Point Objective/i)).toBeDefined();
      expect(screen.getByText(/Archive Verification Drill/i)).toBeDefined();
      expect(screen.getByText('Automated Snapshot')).toBeDefined();
      expect(screen.getByText('Sandbox Verification Drill')).toBeDefined();
    });

    fireEvent.click(screen.getByTestId('data_overview-filter-restore'));
    await waitFor(() => {
      expect(screen.getByText('Sandbox Verification Drill')).toBeDefined();
      expect(screen.queryByText('Automated Snapshot')).toBeNull();
    });
  });

  it('opens Quick Backup Snapshot modal and triggers Sandbox Restore Drill', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <QueryClientProvider client={queryClient}>
          <SuperadminDataOverviewMain />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('data_overview-top-backup-btn')).toBeDefined();
    });

    fireEvent.click(screen.getByTestId('data_overview-top-backup-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('data_overview-quick-backup-modal')).toBeDefined();
    });

    fireEvent.change(screen.getByPlaceholderText(/manual-prod-snap/i), {
      target: { value: 'prod-pre-upgrade-snap' },
    });
    fireEvent.change(screen.getByPlaceholderText(/audit justification/i), {
      target: { value: 'Scheduled safety baseline before upgrade' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Run Local Backup/i }));

    await waitFor(() => {
      expect(mockApiCalls).toHaveBeenCalledWith(expect.stringContaining('quick-backup'), 'POST');
    });

    fireEvent.click(screen.getByTestId('data_overview-run-drill-btn'));
    await waitFor(() => {
      expect(mockApiCalls).toHaveBeenCalledWith(expect.stringContaining('restore-drill'), 'POST');
    });
  });

  it('validates all API payload schemas with Zod', () => {
    expect(SuperadminDataOverviewMetricsSchema.safeParse(MOCK_SUPERADMIN_DATA_OVERVIEW_METRICS).success).toBe(true);
    expect(SuperadminDataOverviewRpoRtoSchema.safeParse(MOCK_SUPERADMIN_DATA_OVERVIEW_RPO_RTO).success).toBe(true);
    expect(
      SuperadminDataOverviewActivityItemSchema.safeParse({
        id: 'a-1',
        timestamp: '2026-12-13T10:00:00.000Z',
        type: 'ARCHIVE',
        title: 'Archive Sweep',
        details: '90-day cold tier transition',
        status: 'SUCCESS',
        durationSeconds: 10,
      }).success,
    ).toBe(true);
    expect(
      SuperadminDataOverviewStorageCategorySchema.safeParse({
        category: 'Core Tables',
        sizeGb: 10.5,
        percentage: 55,
        variant: 'primary',
      }).success,
    ).toBe(true);
    expect(
      SuperadminQuickBackupResponseSchema.safeParse({ snapshotId: 'snap-1', status: 'QUEUED' }).success,
    ).toBe(true);
    expect(
      SuperadminRestoreDrillResponseSchema.safeParse({
        drillId: 'drill-1',
        snapshotId: 'snap-1',
        status: 'COMPLETED',
        checksumVerified: true,
        durationMs: 12,
        tablesVerified: 20,
      }).success,
    ).toBe(true);
  });
});
