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

describe('ManagerAssetsRegisterPage', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    window.history.replaceState(null, '', '/');
  });

  it('renders populated records in EN and HI locales', async () => {
    mockApiFetch.mockResolvedValue(MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS);

    const { unmount } = render(
      <ManagerAssetsRegisterHarness locale="en">
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Daikin 2-Ton Inverter AC').length).toBeGreaterThan(0);
    });
    expect(screen.getByText('Asset Register')).toBeDefined();
    expect(screen.getByText('Server CSV')).toBeDefined();
    unmount();

    render(
      <ManagerAssetsRegisterHarness locale="hi">
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getByText('संपत्ति रजिस्टर')).toBeDefined();
      expect(screen.getByText('सर्वर CSV')).toBeDefined();
    });
  });

  it('renders empty state cleanly', async () => {
    mockApiFetch.mockResolvedValue(MANAGER_ASSETS_REGISTER_SCENARIOS.EMPTY_DATA);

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
    mockApiFetch.mockResolvedValue({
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

  it('sends pure UUIDv4 Idempotency-Key (never targetId:uuid) on delete confirmation', async () => {
    mockApiFetch
      .mockResolvedValueOnce(MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS)
      .mockResolvedValueOnce({
        success: true,
        statusCode: 200,
        requestId: 'req_del',
        message: 'deleted',
        data: { id: '550e8400-e29b-41d4-a716-446655440011', deleted: true },
      })
      .mockResolvedValueOnce(MANAGER_ASSETS_REGISTER_SCENARIOS.EMPTY_DATA);

    render(
      <ManagerAssetsRegisterHarness>
        <ManagerAssetsRegisterPage />
      </ManagerAssetsRegisterHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByLabelText('Delete Daikin 2-Ton Inverter AC').length).toBeGreaterThan(0);
    });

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
