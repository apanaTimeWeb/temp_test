import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  fetchAdminLockerPolicy,
  saveAdminLockerPolicy,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import { AdminLockersMatrixSettingsModal } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixSettingsModal';
import { ADMIN_LOCKERS_MATRIX_API } from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import { useAdminLockersLockerMatrix } from '@/app/frontend_admin/admin_lockers/lockers_matrix/hooks/useAdminLockersMatrixLockerMatrix';
import { mswTestServer } from '@/app/frontend_admin/test/mswServer';

describe('Locker Rent & Deposit Settings Modal', () => {
  it('renders pricing form and saves updated rent and security deposit policy', () => {
    const onSavePolicy = vi.fn();
    const onClose = vi.fn();

    render(
      <AdminLockersMatrixSettingsModal
        isOpen={true}
        onClose={onClose}
        currentPolicy={{
          monthlyRent: 200,
          securityDeposit: 500,
          lostKeyFee: 150,
          lateFeePerDay: 20,
          branchName: 'All Branches',
        }}
        onSavePolicy={onSavePolicy}
      />,
    );

    expect(screen.getByText('Locker Rent & Caution Deposit Settings')).toBeTruthy();
    expect(screen.getByDisplayValue('200')).toBeTruthy();
    expect(screen.getByDisplayValue('500')).toBeTruthy();

    const saveBtn = screen.getByRole('button', { name: /Save Policy Settings/i });
    fireEvent.click(saveBtn);

    expect(onSavePolicy).toHaveBeenCalled();
    expect(onSavePolicy.mock.calls[0][0].monthlyRent).toBe(200);
    expect(onSavePolicy.mock.calls[0][0].securityDeposit).toBe(500);
  });

  it('normalizes backend uppercase locker statuses and hydrates student/branch/key fields without unknown collapse', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost');
    mswTestServer.use(
      http.get(`*${ADMIN_LOCKERS_MATRIX_API.LIST}`, () =>
        HttpResponse.json({
          success: true,
          message: 'Lockers fetched.',
          data: [
            {
              id: '11111111-1111-4111-8111-111111111111',
              branchId: '22222222-2222-4222-8222-222222222222',
              branchName: 'North Wing',
              lockerCode: 'L-01',
              status: 'FREE',
            },
            {
              id: '11111111-1111-4111-8111-111111111112',
              branchId: '22222222-2222-4222-8222-222222222222',
              branchName: 'North Wing',
              lockerCode: 'L-02',
              status: 'OCCUPIED',
              studentName: 'Meera Joshi',
              smartId: 'SL-99',
              studentPhone: '9876509876',
              keyNumber: 'KEY-02',
              expiryDate: '2026-05-15',
            },
            {
              id: '11111111-1111-4111-8111-111111111113',
              branchId: '22222222-2222-4222-8222-222222222222',
              branchName: 'North Wing',
              lockerCode: 'L-03',
              status: 'MAINTENANCE',
            },
          ],
          requestId: 'req-lockers-hydrated',
        }),
      ),
    );

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(() => useAdminLockersLockerMatrix('ALL'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.map((l) => l.status)).toEqual(['free', 'occupied', 'maintenance']);
    expect(result.current.data?.[1].student).toBe('Meera Joshi');
    expect(result.current.data?.[1].phone).toBe('9876509876');
    expect(result.current.data?.[1].branchName).toBe('North Wing');
    expect(result.current.data?.[1].keyNumber).toBe('KEY-02');
    unmount();
    queryClient.clear();
    vi.unstubAllEnvs();
  });

  it('persists locker pricing policy via DB policy API and enforces 1:1 submodule routes', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost');
    let savedBody: Record<string, unknown> | null = null;
    mswTestServer.use(
      http.get(`*${ADMIN_LOCKERS_MATRIX_API.POLICY}`, () =>
        HttpResponse.json({
          success: true,
          message: 'Policy fetched.',
          data: {
            id: 'pol-1',
            monthlyRentMinor: '25000',
            securityDepositMinor: '60000',
            lostKeyFeeMinor: '15000',
            lateFeePerDayMinor: '2500',
            currency: 'INR',
          },
          requestId: 'req-policy-get',
        }),
      ),
      http.put(`*${ADMIN_LOCKERS_MATRIX_API.POLICY}`, async ({ request }) => {
        savedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          message: 'Policy saved.',
          data: {
            id: 'pol-1',
            monthlyRentMinor: String(savedBody.monthlyRentMinor),
            securityDepositMinor: String(savedBody.securityDepositMinor),
            lostKeyFeeMinor: String(savedBody.lostKeyFeeMinor),
            lateFeePerDayMinor: String(savedBody.lateFeePerDayMinor),
            currency: 'INR',
          },
          requestId: 'req-policy-put',
        });
      }),
    );

    const policy = await fetchAdminLockerPolicy('ALL');
    expect(policy.monthlyRentMinor).toBe('25000');

    const saved = await saveAdminLockerPolicy(
      {
        monthlyRentMinor: 30000,
        securityDepositMinor: 75000,
        lostKeyFeeMinor: 20000,
        lateFeePerDayMinor: 3000,
        currency: 'INR',
      },
      '11111111-1111-4111-8111-111111111111',
    );
    expect(saved.monthlyRentMinor).toBe('30000');
    expect(ADMIN_LOCKERS_MATRIX_API.LIST).toBe('/api/v1/admin/seats_shifts_lockers/lockers');
    expect(ADMIN_LOCKERS_MATRIX_API.POLICY).toBe('/api/v1/admin/seats_shifts_lockers/lockers/policy');
    vi.unstubAllEnvs();
  });
});
