// api/superadmin_analytics_usage_reports.api.ts
// API Service for Superadmin Usage Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/config/superadmin_analytics_usage_reports.url_config';
import {
  usageReportExportResponseSchema,
  usageReportsOverviewSchema,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/schemas/superadmin_analytics_usage_reports.schemas';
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
    if (!res.success) {
      throw new Error(res.message || 'Failed to fetch usage reports overview');
    }
    if (res.data !== undefined) {
      const parsed = usageReportsOverviewSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid usage reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = usageReportsOverviewSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid usage reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return {
      success: true,
      message: 'OK',
      data: parsed.data,
      requestId: 'req-usage-reports',
    };
  }
  throw new Error('Unexpected response from analytics endpoint');
}

export async function requestUsageReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsUsageReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string; report?: UsageReportsOverviewData }>> {
  const res = await apiFetch<{ downloadUrl?: string; message: string; report?: UsageReportsOverviewData }>(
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
    if (res.data !== undefined) {
      const parsed = usageReportExportResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid usage report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = usageReportExportResponseSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid usage report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return {
      success: true,
      message: 'OK',
      data: parsed.data,
      requestId: 'req-usage-exp-001',
    };
  }
  throw new Error('Unexpected response from export endpoint');
}
