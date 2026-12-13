// api/superadmin_analytics_usage_reports.api.ts
// API Service for Superadmin Usage Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/config/superadmin_analytics_usage_reports.url_config';
import type {
  UsageReportsOverviewData,
  SuperadminAnalyticsUsageReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';

export async function fetchUsageReportsOverview(
  filters: SuperadminAnalyticsUsageReportsFilters
): Promise<ApiResponse<UsageReportsOverviewData>> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });

  const res = await apiFetch<UsageReportsOverviewData>(
    `${SUPERADMIN_ANALYTICS_USAGE_REPORTS_API.getOverview}?${query.toString()}`
  );
  if (res && typeof res.success === 'boolean') {
    return res;
  }
  if (res && typeof res === 'object') {
    return {
      success: true,
      message: 'OK',
      data: res as unknown as UsageReportsOverviewData,
      requestId: 'req-usage-reports',
    };
  }
  throw new Error('Unexpected response from analytics endpoint');
}

export async function requestUsageReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsUsageReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string }>> {
  const res = await apiFetch<{ downloadUrl?: string; message: string }>(
    SUPERADMIN_ANALYTICS_USAGE_REPORTS_API.exportReport,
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
      throw new Error(res.message || 'Failed to export usage report');
    }
    return res;
  }
  if (res && typeof res === 'object') {
    return {
      success: true,
      message: 'OK',
      data: res as unknown as { downloadUrl?: string; message: string },
      requestId: 'req-usage-exp-001',
    };
  }
  throw new Error('Unexpected response from export endpoint');
}
