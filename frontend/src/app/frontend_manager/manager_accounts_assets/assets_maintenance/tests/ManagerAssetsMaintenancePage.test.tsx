import ManagerAssetsMaintenancePage from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenancePage';
import { MANAGER_ASSETS_MAINTENANCE_API } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config';
import { MANAGER_ASSETS_MAINTENANCE_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/mocks/scenarios/manager_assets_maintenance.scenarios';
import { ManagerAssetsMaintenanceHarness } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/tests/harness/ManagerAssetsMaintenanceHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn(), createIdempotencyKey: vi.fn(() => '550e8400-e29b-41d4-a716-44665544cccc') };
});

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'mgr-1', tenantId: 'lib-1', branchId: 'br-1', role: 'MANAGER' }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('ManagerAssetsMaintenancePage integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('renders populated rows, advances status via confirmation modal, and exports server CSV', async () => {
    mockApiFetch.mockImplementation(async (endpoint: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return { success: true, message: 'Updated', requestId: 'r-patch', data: { ...MANAGER_ASSETS_MAINTENANCE_SCENARIOS.logs[0], status: 'IN_PROGRESS' } };
      }
      if (endpoint.includes('/export-csv')) {
        return { success: true, message: 'OK', requestId: 'r-csv', data: { filename: 'mnt.csv', csv: 'id,issue\n1,AC', count: 2 } };
      }
      return MANAGER_ASSETS_MAINTENANCE_SCENARIOS.ACTIVE_RECORDS;
    });

    render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenancePage view="list" id="mnt-1" />
      </ManagerAssetsMaintenanceHarness>,
    );

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Main Hall AC Unit 1')).toBeInTheDocument();
    expect(within(table).getByText('UPS Inverter Bank A')).toBeInTheDocument();

    fireEvent.click(within(table).getByRole('button', { name: /Start Work/i }));
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Advance/i }));
    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        MANAGER_ASSETS_MAINTENANCE_API.UPDATE_STATUS('550e8400-e29b-41d4-a716-446655440301'),
        expect.objectContaining({ method: 'PATCH', idempotencyKey: '550e8400-e29b-41d4-a716-44665544cccc' }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Server CSV/i }));
    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        expect.stringContaining(MANAGER_ASSETS_MAINTENANCE_API.EXPORT_CSV),
        { method: 'GET' },
      );
    });
  });

  it('renders localized empty state when API returns zero rows', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ASSETS_MAINTENANCE_SCENARIOS.EMPTY_DATA);
    render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenancePage />
      </ManagerAssetsMaintenanceHarness>,
    );
    expect(await screen.findByTestId('manager_assets_maintenance-empty-state')).toBeInTheDocument();
  });

  it('renders safe error alert with retry button on 500 error', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ASSETS_MAINTENANCE_SCENARIOS.SERVER_500_ERROR);
    render(
      <ManagerAssetsMaintenanceHarness>
        <ManagerAssetsMaintenancePage />
      </ManagerAssetsMaintenanceHarness>,
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('renders Hindi locale accurately', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ASSETS_MAINTENANCE_SCENARIOS.ACTIVE_RECORDS);
    render(
      <ManagerAssetsMaintenanceHarness locale="hi">
        <ManagerAssetsMaintenancePage />
      </ManagerAssetsMaintenanceHarness>,
    );
    expect(await screen.findByRole('heading', { name: 'संपत्ति रखरखाव' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'सर्वर CSV' })).toBeInTheDocument();
  });
});
