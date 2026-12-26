import {
  createManagerPaymentPromise,
  exportManagerPaymentPromisesReport,
  fetchManagerPaymentPromiseMembers,
  fetchManagerPaymentPromises,
  markManagerPaymentPromisePaid,
  updateManagerPaymentPromise,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import { MANAGER_FINANCE_PAYMENT_PROMISES_API } from '@/app/frontend_manager/manager_finance/finance_payment_promises/config/manager_finance_payment_promises.url_config';
import { MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_payment_promises/mocks/scenarios/manager_finance_payment_promises.scenarios';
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

describe('manager_finance_payment_promises.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerPaymentPromises', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows,
    });

    const res = await fetchManagerPaymentPromises({ status: 'pending' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].id).toBe('101');
      expect(res.data[0].promisedAmount).toBe(2500);
      expect(res.data[0].remarks).toBe('Requested extension');
      expect(res.data[0].status).toBe('pending');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_FINANCE_PAYMENT_PROMISES_API.LIST}?status=pending`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerPaymentPromises();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on create, update, and mark-paid', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0],
    });
    const created = await createManagerPaymentPromise(
      { memberId: 'mem-1', promisedAmountMinor: 2500, expectedDate: '2026-04-22' },
      'idem-create-1',
    );
    expect(created.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_PAYMENT_PROMISES_API.CREATE,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-create-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0],
    });
    const updated = await updateManagerPaymentPromise('101', { expectedDate: '2026-04-25' }, 'idem-upd-2');
    expect(updated.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_PAYMENT_PROMISES_API.UPDATE('101'),
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-upd-2' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { ...MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0], status: 'FULFILLED' },
    });
    const paid = await markManagerPaymentPromisePaid('101', 'idem-paid-3');
    expect(paid.success).toBe(true);
    if (paid.success) {
      expect(paid.data.status).toBe('fulfilled');
    }
  });

  it('validates CSV export payload on exportManagerPaymentPromisesReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-5',
      data: { filename: 'promises.csv', csv: 'id,studentName\n101,Rohan', count: 1 },
    });

    const res = await exportManagerPaymentPromisesReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('promises.csv');
      expect(res.data.count).toBe(1);
    }
  });

  it('normalizes member candidates from /members endpoint', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-members',
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          smartId: 'LIB-101',
          name: 'Aarav Sharma',
          phone: '9876543210',
          seat: 'S-12',
          status: 'ACTIVE',
          dueFeeMinor: 150000,
        },
      ],
    });

    const res = await fetchManagerPaymentPromiseMembers();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0].id).toBe('11111111-1111-4111-8111-111111111111');
      expect(res.data[0].smartId).toBe('LIB-101');
      expect(res.data[0].dueFeeMinor).toBe(150000);
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_PAYMENT_PROMISES_API.MEMBERS,
      { method: 'GET' },
    );
  });
});
