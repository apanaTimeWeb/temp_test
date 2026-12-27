import {
  fetchManagerDashboardData,
  ManagerDashboardOverviewContractBlockedError,
  ManagerDashboardOverviewRequestError,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { managerDashboardHandlers } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/mocks/manager_dashboard_overview_handlers/ManagerDashboardOverviewHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer(...managerDashboardHandlers);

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

describe('ManagerDashboardOverview MSW handlers and API error mapping', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('returns populated overview data through Zod boundary validation', async () => {
    const result = await fetchManagerDashboardData({ timeRange: 'today' });
    expect(result.kpiData).toHaveLength(1);
    expect(result.kpiData[0]?.value).toBe(142);
    expect(result.seatData[0]?.id).toBe('A-01');
    expect(result.recentAdmissions[0]?.smartId).toBe('LIB-101');
  });

  it('returns empty arrays in empty testMode', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, () =>
        HttpResponse.json({
          success: true,
          message: 'Empty',
          data: { kpiData: [], seatData: [], actionItems: [], recentAdmissions: [], recentEnquiries: [] },
        }),
      ),
    );
    const result = await fetchManagerDashboardData();
    expect(result.kpiData).toEqual([]);
    expect(result.seatData).toEqual([]);
    expect(result.actionItems).toEqual([]);
  });

  it('throws ManagerDashboardOverviewRequestError on 500 server error', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, () =>
        HttpResponse.json(
          { success: false, message: 'Boom', data: null, errorCode: 'SERVER_ERROR', statusCode: 500 },
          { status: 500 },
        ),
      ),
    );
    await expect(fetchManagerDashboardData()).rejects.toMatchObject({
      name: 'ManagerDashboardOverviewRequestError',
      statusCode: 500,
      errorCode: 'SERVER_ERROR',
    });
  });

  it('throws ManagerDashboardOverviewRequestError on 401 unauthorized', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, () =>
        HttpResponse.json(
          { success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401 },
          { status: 401 },
        ),
      ),
    );
    await expect(fetchManagerDashboardData()).rejects.toBeInstanceOf(ManagerDashboardOverviewRequestError);
    await expect(fetchManagerDashboardData()).rejects.toMatchObject({ statusCode: 401, errorCode: 'UNAUTHORIZED' });
  });

  it('throws ManagerDashboardOverviewRequestError on 504 timeout', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, () =>
        HttpResponse.json(
          { success: false, message: 'Timeout', data: null, errorCode: 'NETWORK_TIMEOUT', statusCode: 504 },
          { status: 504 },
        ),
      ),
    );
    await expect(fetchManagerDashboardData()).rejects.toMatchObject({
      statusCode: 504,
      errorCode: 'NETWORK_TIMEOUT',
    });
  });

  it('throws ManagerDashboardOverviewContractBlockedError when payload violates Zod schema', async () => {
    server.use(
      http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, () =>
        HttpResponse.json({
          success: true,
          message: 'Bad payload',
          data: { invalidShape: true },
        }),
      ),
    );
    await expect(fetchManagerDashboardData()).rejects.toBeInstanceOf(ManagerDashboardOverviewContractBlockedError);
  });

  it('serves all 5 registered overview slice endpoints with Rule 59 error fields on failure', async () => {
    for (const url of [
      MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW,
      MANAGER_DASHBOARD_OVERVIEW_API.KPIS,
      MANAGER_DASHBOARD_OVERVIEW_API.RECENT_ACTIVITY,
      MANAGER_DASHBOARD_OVERVIEW_API.OCCUPANCY,
      MANAGER_DASHBOARD_OVERVIEW_API.QUICK_STATS,
    ]) {
      const okRes = await fetch(`http://localhost${url}`);
      expect(okRes.status).toBe(200);
      const okBody = (await okRes.json()) as { success: boolean; requestId?: string };
      expect(okBody.success).toBe(true);
      expect(okBody.requestId).toBeTruthy();

      const errRes = await fetch(`http://localhost${url}?__testMode=error`);
      expect(errRes.status).toBe(500);
      const errBody = (await errRes.json()) as { success: boolean; error?: string; errorCode?: string };
      expect(errBody.success).toBe(false);
      expect(errBody.error).toBe('INTERNAL_SERVER_ERROR');
      expect(errBody.errorCode).toBe('SERVER_ERROR');
    }
  });
});
