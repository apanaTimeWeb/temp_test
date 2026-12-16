import { fetchManagerReports } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.api';
import { apiFetch } from '@/lib/api';
import { beforeEach,describe,expect,it,vi } from 'vitest';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));
const apiFetchMock = vi.mocked(apiFetch);

describe('dashboard reports fail-closed API contract', () => {
  beforeEach(() => vi.resetAllMocks());

  it('issues a request to the authoritative reports endpoint in live mode', async () => {
    apiFetchMock.mockResolvedValue({ success: false, message: 'down', data: null, errorCode: 'ERR', statusCode: 503, requestId: 'req-1' } as never);
    await expect(fetchManagerReports('This Week')).rejects.toThrow('down');
    expect(apiFetchMock).toHaveBeenCalledWith('/api/v1/manager/dashboard/reports?range=This+Week', { method: 'GET' });
  });

  it('forwards custom startDate, endDate, and branchId when specified', async () => {
    apiFetchMock.mockResolvedValue({ success: false, message: 'down', data: null, errorCode: 'ERR', statusCode: 503, requestId: 'req-2' } as never);
    await expect(
      fetchManagerReports({
        dateRange: 'This Month',
        startDate: '2026-10-01',
        endDate: '2026-10-15',
        branchId: '11111111-1111-4111-8111-111111111111',
      }),
    ).rejects.toThrow('down');
    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/v1/manager/dashboard/reports?range=This+Month&startDate=2026-10-01&endDate=2026-10-15&branchId=11111111-1111-4111-8111-111111111111',
      { method: 'GET' },
    );
  });
});
