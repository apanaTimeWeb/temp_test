import {
  exportManagerAutoSuspendReport,
  fetchManagerAutoSuspendList,
  reinstateManagerAutoSuspendStudent,
  suspendManagerAutoSuspendStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.api';
import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import { MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/mocks/scenarios/manager_finance_auto_suspend.scenarios';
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

describe('manager_finance_auto_suspend.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerAutoSuspendList', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows,
    });

    const res = await fetchManagerAutoSuspendList({ status: 'suspended' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.rows[0].id).toBe(301);
      expect(res.data.rows[0].seat).toBe('C-09');
      expect(res.data.rows[0].daysOverdue).toBe(10);
      expect(res.data.config.currentlySuspended).toBe(1);
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_FINANCE_AUTO_SUSPEND_API.LIST}?status=suspended`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: 'unexpected-string',
    });

    const res = await fetchManagerAutoSuspendList();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on suspend and reinstate mutations', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows[0],
    });
    const suspended = await suspendManagerAutoSuspendStudent('301', 'idem-susp-1', 'Overdue');
    expect(suspended.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_AUTO_SUSPEND_API.SUSPEND('301'),
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-susp-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { ...MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows[0], status: 'ACTIVE' },
    });
    const reinstated = await reinstateManagerAutoSuspendStudent('301', 'idem-reinstate-2');
    expect(reinstated.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_AUTO_SUSPEND_API.REINSTATE('301'),
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-reinstate-2' }),
    );
  });

  it('validates CSV export payload on exportManagerAutoSuspendReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'auto-suspend.csv', csv: 'id,studentName\n301,Rohan', count: 1 },
    });

    const res = await exportManagerAutoSuspendReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('auto-suspend.csv');
      expect(res.data.count).toBe(1);
    }
  });
});
