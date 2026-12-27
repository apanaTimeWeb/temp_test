import ManagerAssetsRegisterPage from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterPage';
import { MANAGER_ASSETS_REGISTER_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/mocks/scenarios/manager_assets_register.scenarios';
import { ManagerAssetsRegisterHarness } from '@/app/frontend_manager/manager_accounts_assets/assets_register/tests/harness/ManagerAssetsRegisterHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: vi.fn(() => '550e8400-e29b-41d4-a716-446655440123'),
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(() => ({
    id: 'u_mgr_1',
    role: 'manager',
    tenantId: 't_1',
    branchId: 'b_1',
  })),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

const MOCK_KPIS = {
  success: true,
  statusCode: 200,
  requestId: 'req_kpis',
  message: 'ok',
  data: {
    totalAssets: 12,
    operationalCount: 9,
    maintenanceRequiredCount: 1,
    underRepairCount: 1,
    disposedCount: 1,
    totalBookValueMinor: '12500000',
    currency: 'INR',
  },
};

function mockListAndKpis(listResponse: unknown) {
  mockApiFetch.mockImplementation(async (url: string) => {
    if (String(url).includes('/kpis')) return MOCK_KPIS;
    return listResponse;
  });
}

describe('ManagerAssetsRegisterPage', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    window.history.replaceState(null, '', '/');
  });

  it('renders populated records in EN and HI locales and calls server KPIs endpoint', async () => {
    mockListAndKpis(MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS);

    const { unmount } = render(
      <ManagerAssetsRegisterHarness locale="en">
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Daikin 2-Ton Inverter AC').length).toBeGreaterThan(0);
    });
    expect(screen.getByText('Asset Register')).toBeDefined();
    expect(screen.getByText('Export CSV')).toBeDefined();
    expect(screen.queryByText('Server CSV')).toBeNull();
    expect(mockApiFetch.mock.calls.some((c) => String(c[0]).includes('/kpis'))).toBe(true);
    expect(screen.getAllByText('12').length).toBeGreaterThanOrEqual(2);
    unmount();

    render(
      <ManagerAssetsRegisterHarness locale="hi">
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getByText('संपत्ति रजिस्टर')).toBeDefined();
      expect(screen.getByText('CSV निर्यात करें')).toBeDefined();
    });
  });

  it('renders empty state cleanly', async () => {
    mockListAndKpis(MANAGER_ASSETS_REGISTER_SCENARIOS.EMPTY_DATA);

    render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('No assets found.').length).toBeGreaterThan(0);
    });
  });

  it('renders safe localized error on 500 without leaking raw message', async () => {
    mockListAndKpis({
      success: false,
      statusCode: 500,
      errorCode: 'INTERNAL_SERVER_ERROR',
      requestId: 'req_500',
      message: 'SELECT * FROM secret_table crashed',
      data: null,
    });

    render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeDefined();
    });
    expect(screen.queryByText(/secret_table/)).toBeNull();
    expect(screen.getByText('Server error occurred while processing assets.')).toBeDefined();
  });

  it('disables delete for active assets and sends pure UUIDv4 Idempotency-Key when deleting a disposed asset', async () => {
    const disposedScenario = {
      ...MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS,
      data: MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS.data.map((item, idx) =>
        idx === 0 ? { ...item, status: 'DISPOSED' } : { ...item, status: 'UNDER_REPAIR' },
      ),
    };
    let deleted = false;
    mockApiFetch.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (String(url).includes('/kpis')) return MOCK_KPIS;
      if (opts?.method === 'DELETE') {
        deleted = true;
        return {
          success: true,
          statusCode: 200,
          requestId: 'req_del',
          message: 'deleted',
          data: { id: '550e8400-e29b-41d4-a716-446655440011', deleted: true },
        };
      }
      return deleted ? MANAGER_ASSETS_REGISTER_SCENARIOS.EMPTY_DATA : disposedScenario;
    });

    render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByLabelText('Delete Daikin 2-Ton Inverter AC').length).toBeGreaterThan(0);
    });
    // Non-disposed (UNDER_REPAIR) asset has delete disabled AND renders as Under Maintenance (MGR-29.1)!
    const nonDisposedBtns = screen.getAllByRole('button', { name: /Delete .*$/i }).filter((b) => (b as HTMLButtonElement).disabled);
    expect(nonDisposedBtns.length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByLabelText('Delete Daikin 2-Ton Inverter AC')[0]);
    fireEvent.click(screen.getByText('Delete Asset'));

    await waitFor(() => {
      const delCall = mockApiFetch.mock.calls.find(
        (c) => typeof c[1] === 'object' && c[1]?.method === 'DELETE',
      );
      expect(delCall).toBeDefined();
      expect(delCall?.[1]?.idempotencyKey).toMatch(UUID_V4_RE);
    });
  });
});
