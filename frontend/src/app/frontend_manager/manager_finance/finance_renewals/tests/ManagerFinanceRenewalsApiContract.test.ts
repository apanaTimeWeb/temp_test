import {
  autoReleaseManagerRenewalSeats,
  exportManagerRenewalsReport,
  fetchManagerRenewals,
  releaseManagerRenewalSeat,
  renewManagerStudentSubscription,
  sendManagerRenewalReminder,
} from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_RENEWALS_API } from '@/app/frontend_manager/manager_finance/finance_renewals/config/manager_finance_renewals.url_config';
import { MANAGER_FINANCE_RENEWALS_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_renewals/mocks/scenarios/manager_finance_renewals.scenarios';
import * as apiModule from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
  };
});

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_finance_renewals.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerRenewals', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_FINANCE_RENEWALS_SCENARIOS.backendDomainShape,
    });

    const res = await fetchManagerRenewals({ filter: 'expiring_7' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].studentName).toBe('Rohan Gupta');
      expect(res.data[0].plan).toBe('Elite');
      expect(res.data[0].shift).toBe('Full Day');
      expect(res.data[0].due).toBe(2500);
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_FINANCE_RENEWALS_API.LIST}?filter=expiring_7`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { unexpected: 'shape' },
    });

    const res = await fetchManagerRenewals();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_CONTRACT');
    }
  });

  it('forwards mandatory idempotencyKey on renewManagerStudentSubscription', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: {
        memberId: 'mem-1',
        newExpiryDate: '2026-05-20',
        receiptNumber: 'RCP-101',
        amountPaidMinor: 150000,
        dueFeeMinor: 0,
        status: 'ACTIVE',
      },
    });

    const res = await renewManagerStudentSubscription(
      'mem-1',
      { planId: 'plan-prem', amountPaidMinor: 150000, paymentMode: 'CASH' },
      'idem-renew-123',
    );
    expect(res.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_RENEWALS_API.RENEW('mem-1'),
      expect.objectContaining({
        method: 'POST',
        idempotencyKey: 'idem-renew-123',
      }),
    );
  });

  it('forwards mandatory idempotencyKey on sendManagerRenewalReminder', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { memberId: 'mem-1', sent: true },
    });

    const res = await sendManagerRenewalReminder('mem-1', 'idem-rem-456');
    expect(res.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_RENEWALS_API.SEND_REMINDER('mem-1'),
      { method: 'POST', idempotencyKey: 'idem-rem-456' },
    );
  });

  it('validates CSV export payload on exportManagerRenewalsReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'renewals.csv', csv: 'id,name\n1,Aarav', count: 1 },
    });

    const res = await exportManagerRenewalsReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('renewals.csv');
      expect(res.data.count).toBe(1);
    }
  });

  it('forwards mandatory idempotencyKey on releaseManagerRenewalSeat and autoReleaseManagerRenewalSeats', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-rel-1',
      data: { releasedCount: 1, releasedIds: ['mem-1'] },
    });
    const single = await releaseManagerRenewalSeat('mem-1', 'idem-rel-1');
    expect(single.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_RENEWALS_API.RELEASE_SEAT('mem-1'),
      { method: 'POST', idempotencyKey: 'idem-rel-1' },
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-rel-2',
      data: { releasedCount: 3, releasedIds: ['mem-1', 'mem-2', 'mem-3'] },
    });
    const autoRes = await autoReleaseManagerRenewalSeats('idem-auto-2');
    expect(autoRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_RENEWALS_API.AUTO_RELEASE_SEATS,
      { method: 'POST', idempotencyKey: 'idem-auto-2' },
    );
  });
});
