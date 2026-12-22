import {
  fetchManagerReports,
  ManagerDashboardReportsContractBlockedError,
  ManagerDashboardReportsRequestError,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.api';
import { MANAGER_DASHBOARD_REPORTS_API, MANAGER_DASHBOARD_REPORTS_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { managerReportsHandlers } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/mocks/manager_dashboard_reports_handlers/ManagerDashboardReportsHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer(...managerReportsHandlers);

vi.mock('@/lib/api', () => ({
  apiFetch: async <T>(url: string) => {
    const res = await fetch(`http://localhost${url}`);
    return (await res.json()) as {
      success: boolean;
      message: string;
      data: T | null;
      errorCode?: string;
      statusCode: number;
      requestId?: string;
    };
  },
}));

describe('Manager Reports MSW handlers and API contract guard', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('keeps browser route separate from live API contract and registers MSW handlers', () => {
    expect(MANAGER_DASHBOARD_REPORTS_ROUTES.REPORTS).toBe('/frontend_manager/manager_dashboard/dashboard_reports');
    expect(MANAGER_DASHBOARD_REPORTS_API.REPORTS).toBe('/api/v1/manager/dashboard/reports');
    expect(managerReportsHandlers.length).toBeGreaterThan(0);
  });

  it('returns populated report data through Zod boundary validation', async () => {
    const result = await fetchManagerReports('This Month');
    expect(result.kpiCards).toHaveLength(1);
    expect(result.kpiCards[0]?.value).toBe('142');
    expect(result.occupancyData[0]?.name).toBe('Morning');
  });

  it('returns empty arrays when backend responds with empty collections', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_REPORTS_API.REPORTS}`, () =>
        HttpResponse.json({
          success: true,
          message: 'Empty',
          data: {
            kpiCards: [],
            occupancyData: [],
            growthData: [],
            attendanceData: [],
            absenteesChartData: [],
            complaintsData: [],
            absenteeRows: [],
            conversionRows: [],
            seatRows: [],
            lockerRows: [],
            maintenanceRows: [],
          },
        }),
      ),
    );
    const result = await fetchManagerReports('This Week');
    expect(result.kpiCards).toEqual([]);
    expect(result.seatRows).toEqual([]);
  });

  it('throws ManagerDashboardReportsRequestError on 500, 401, and 504 responses', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_REPORTS_API.REPORTS}`, () =>
        HttpResponse.json(
          { success: false, message: 'Server error', data: null, errorCode: 'ERR_INTERNAL_500', statusCode: 500 },
          { status: 500 },
        ),
      ),
    );
    await expect(fetchManagerReports('This Month')).rejects.toMatchObject({ statusCode: 500, errorCode: 'ERR_INTERNAL_500' });

    server.use(
      http.get(`*${MANAGER_DASHBOARD_REPORTS_API.REPORTS}`, () =>
        HttpResponse.json(
          { success: false, message: 'Unauthorized', data: null, errorCode: 'ERR_UNAUTHORIZED', statusCode: 401 },
          { status: 401 },
        ),
      ),
    );
    await expect(fetchManagerReports('This Month')).rejects.toBeInstanceOf(ManagerDashboardReportsRequestError);

    server.use(
      http.get(`*${MANAGER_DASHBOARD_REPORTS_API.REPORTS}`, () =>
        HttpResponse.json(
          { success: false, message: 'Timeout', data: null, errorCode: 'ERR_TIMEOUT', statusCode: 504 },
          { status: 504 },
        ),
      ),
    );
    await expect(fetchManagerReports('This Month')).rejects.toMatchObject({ statusCode: 504, errorCode: 'ERR_TIMEOUT' });
  });

  it('throws ManagerDashboardReportsContractBlockedError on schema violation', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_REPORTS_API.REPORTS}`, () =>
        HttpResponse.json({ success: true, message: 'Bad shape', data: { invalid: true } }),
      ),
    );
    await expect(fetchManagerReports('This Month')).rejects.toBeInstanceOf(ManagerDashboardReportsContractBlockedError);
  });
});
