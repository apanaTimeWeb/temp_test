// api/superadmin_analytics_platform_reports.api.ts
// API Service for Platform Reports conforming to ApiResponse<T> contract

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/config/superadmin_analytics_platform_reports.url_config';
import {
  platformReportExportResponseSchema,
  platformReportsOverviewSchema,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/schemas/superadmin_analytics_platform_reports.schemas';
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

  const res = await apiFetch<PlatformReportsOverviewData>(
    `${SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API.getOverview}?${query.toString()}`
  );
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new Error(res.message || 'Failed to fetch platform reports overview');
    }
    if (res.data !== undefined) {
      const parsed = platformReportsOverviewSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid platform reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = platformReportsOverviewSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid platform reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { success: true, message: '', data: parsed.data, requestId: '' };
  }
  throw new Error('Unexpected response from platform reports endpoint');
}

export async function requestPlatformReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsPlatformReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string; report?: PlatformReportsOverviewData }>> {
  const res = await apiFetch<{ downloadUrl?: string; message: string; report?: PlatformReportsOverviewData }>(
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
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new Error(res.message || 'Failed to export platform report');
    }
    if (res.data !== undefined) {
      const parsed = platformReportExportResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid platform report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = platformReportExportResponseSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid platform report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { success: true, message: '', data: parsed.data, requestId: '' };
  }
  throw new Error('Unexpected response from export endpoint');
}
