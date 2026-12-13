// api/superadmin_analytics_platform_reports.api.ts
// API Service for Platform Reports conforming to ApiResponse<T> contract

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/config/superadmin_analytics_platform_reports.url_config';
import type {
  PlatformReportsOverviewData,
  SuperadminAnalyticsPlatformReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';

export async function fetchPlatformReportsOverview(
  filters: SuperadminAnalyticsPlatformReportsFilters
): Promise<ApiResponse<PlatformReportsOverviewData>> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });

  try {
    const res = await apiFetch<PlatformReportsOverviewData>(
      `${SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API.getOverview}?${query.toString()}`
    );
    if (res && typeof res.success === 'boolean') {
      return res;
    }
    throw new Error('Unexpected response from platform reports endpoint');
  } catch (err) {
    throw err;
  }
}

export async function requestPlatformReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsPlatformReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string }>> {
  try {
    const res = await apiFetch<{ downloadUrl?: string; message: string }>(
      SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API.exportReport,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': params.idempotencyKey,
        },
        body: JSON.stringify(params),
      }
    );
    if (res && typeof res.success === 'boolean') {
      if (!res.success) {
        throw new Error(res.message || 'Failed to export platform report');
      }
      return res;
    }
    throw new Error('Unexpected response from export endpoint');
  } catch (err) {
    throw err;
  }
}
