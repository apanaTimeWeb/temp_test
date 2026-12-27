// RESPONSIBILITY: Vitest suite verifying AdminAssetsMaintenancePage rendering, filters, states, locale parity, and BigInt formatting.
// FLOW: vitest -> AdminAssetsMaintenancePage.test.tsx

import { AdminAssetsMaintenancePage } from '@/app/frontend_admin/admin_assets/assets_maintenance/components/AdminAssetsMaintenancePage';
import enMessages from '@/app/frontend_admin/admin_assets/assets_maintenance/locales/admin_assets_maintenance_en.json';
import hiMessages from '@/app/frontend_admin/admin_assets/assets_maintenance/locales/admin_assets_maintenance_hi.json';
import { formatMinorCurrency } from '@/app/frontend_admin/admin_assets/assets_maintenance/utils/adminAssetsMaintenanceFormatters';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { apiFetchMock } = vi.hoisted(() => ({
  apiFetchMock: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: apiFetchMock };
});

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ role: 'ADMIN', libraryId: '11111111-1111-4111-8111-111111111111', userId: 'u-1' }),
}));

vi.mock('@/app/frontend_admin/lib/adminBranchContext', () => ({
  useAdminBranch: () => ({
    branches: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Karol Bagh Central' }],
    selectedBranchId: 'ALL',
    selectedBranch: null,
    isAllBranches: true,
  }),
}));

const SAMPLE_LOG = {
  id: '44444444-4444-4444-8444-444444444444',
  libraryId: '11111111-1111-4111-8111-111111111111',
  branchId: '22222222-2222-4222-8222-222222222222',
  branchName: 'Karol Bagh Central',
  assetId: '33333333-3333-4333-8333-333333333333',
  assetCode: 'AC-01',
  assetName: 'Daikin 1.5T AC',
  expenseId: null,
  issue: 'Compressor noise on Hall A',
  reportedDate: '2026-12-20',
  scheduledDate: '2026-12-22',
  completedDate: null,
  vendorName: 'CoolTech',
  costMinor: '250000',
  currency: 'INR',
  status: 'IN_PROGRESS',
  priority: 'URGENT',
  maintenanceType: 'BREAKDOWN',
  autoPostToExpenses: false,
  expensePaymentSource: null,
  revision: 0,
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

const SAMPLE_KPIS = {
  totalLogs: 5,
  pendingCount: 2,
  inProgressCount: 1,
  completedCount: 2,
  completedCostMinor: '480000',
  currency: 'INR',
};

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminAssetsMaintenancePage />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('AdminAssetsMaintenancePage', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it('maintains EN/HI locale key parity and formats BigInt/MIXED minor currency safely', () => {
    const collectKeys = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        return v && typeof v === 'object' ? collectKeys(v as Record<string, unknown>, key) : [key];
      });
    expect(collectKeys(hiMessages).sort()).toEqual(collectKeys(enMessages).sort());
    expect(formatMinorCurrency('480000', 'INR', 'en-IN')).toBe('₹4,800');
    expect(formatMinorCurrency('0', 'MIXED', 'en-IN')).toBe('—');
  });

  it('renders KPIs, read-only badge, table row, and mobile card from API data', async () => {
    apiFetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/kpis')) {
        return { success: true, message: 'OK', data: SAMPLE_KPIS, requestId: 'r1' };
      }
      return {
        success: true,
        message: 'OK',
        data: [SAMPLE_LOG],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'r2',
      };
    });

    renderPage();

    expect(screen.getByTestId('admin_assets_maintenance-readonly-badge')).toHaveTextContent(
      'Managed by Branch Managers',
    );
    await waitFor(() => {
      expect(screen.getByTestId(`admin_assets_maintenance-row-${SAMPLE_LOG.id}`)).toBeInTheDocument();
    });
    expect(screen.getByTestId(`admin_assets_maintenance-mobile-card-${SAMPLE_LOG.id}`)).toBeInTheDocument();
    expect(screen.getByTestId('admin_assets_maintenance-kpi-total')).toHaveTextContent('5');
    expect(screen.getByTestId('admin_assets_maintenance-kpi-completed-cost')).toHaveTextContent('₹4,800');
  });

  it('renders empty state when no logs match', async () => {
    apiFetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/kpis')) {
        return {
          success: true,
          message: 'OK',
          data: { totalLogs: 0, pendingCount: 0, inProgressCount: 0, completedCount: 0, completedCostMinor: '0', currency: 'INR' },
          requestId: 'r1',
        };
      }
      return {
        success: true,
        message: 'OK',
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'r2',
      };
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('admin_assets_maintenance-empty-state')).toBeInTheDocument();
    });
  });

  it('renders error banner with Retry button on API failure and forwards filter changes', async () => {
    apiFetchMock.mockRejectedValue(new Error('Network down'));
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('admin_assets_maintenance-error-banner')).toBeInTheDocument();
    });
    const retryBtn = screen.getByTestId('admin_assets_maintenance-retry-btn');
    const callsBefore = apiFetchMock.mock.calls.length;
    fireEvent.click(retryBtn);
    await waitFor(() => {
      expect(apiFetchMock.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it('forwards status, priority, type, and debounced search filters to API', async () => {
    apiFetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/kpis')) {
        return { success: true, message: 'OK', data: SAMPLE_KPIS, requestId: 'r1' };
      }
      return {
        success: true,
        message: 'OK',
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'r2',
      };
    });

    renderPage();
    await waitFor(() => expect(screen.getByTestId('admin_assets_maintenance-filter-status')).toBeInTheDocument());

    fireEvent.change(screen.getByTestId('admin_assets_maintenance-filter-status'), { target: { value: 'PENDING' } });
    fireEvent.change(screen.getByTestId('admin_assets_maintenance-filter-priority'), { target: { value: 'EMERGENCY' } });
    fireEvent.change(screen.getByTestId('admin_assets_maintenance-filter-type'), { target: { value: 'BREAKDOWN' } });
    fireEvent.change(screen.getByTestId('admin_assets_maintenance-filter-search'), { target: { value: 'coil' } });

    await waitFor(() => {
      const urls = apiFetchMock.mock.calls.map((c) => String(c[0]));
      expect(
        urls.some(
          (u) =>
            u.includes('status=PENDING') &&
            u.includes('priority=EMERGENCY') &&
            u.includes('maintenanceType=BREAKDOWN') &&
            u.includes('search=coil'),
        ),
      ).toBe(true);
    }, { timeout: 1500 });
  });
});
