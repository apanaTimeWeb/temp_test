// api/superadmin_analytics_platform_reports.api.ts
// API Service for Platform Reports conforming to ApiResponse<T> contract

import { apiFetch, type ApiResponse } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/config/superadmin_analytics_platform_reports.url_config';
import type {
  PlatformReportsOverviewData,
  SuperadminAnalyticsPlatformReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import { SUPERADMIN_PLATFORM_REPORTS_SCENARIOS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/mocks/scenarios/superadmin_analytics_platform_reports.scenarios';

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
    if (isFrontendDemoModeEnabled()) {
      return SUPERADMIN_PLATFORM_REPORTS_SCENARIOS.ACTIVE_RECORDS.envelope as ApiResponse<PlatformReportsOverviewData>;
    }
    throw new Error('Unexpected response from platform reports endpoint');
  } catch (err) {
    if (isFrontendDemoModeEnabled()) {
      return SUPERADMIN_PLATFORM_REPORTS_SCENARIOS.ACTIVE_RECORDS.envelope as ApiResponse<PlatformReportsOverviewData>;
    }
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
      return res;
    }
    if (isFrontendDemoModeEnabled()) {
      return {
      success: true,
      message: `Export as ${params.format.toUpperCase()} initiated successfully`,
      data: { message: 'Export job queued' },
      requestId: 'req-export-001',
    };
    }
    throw new Error('Unexpected response from export endpoint');
  } catch (err) {
    if (isFrontendDemoModeEnabled()) {
      return {
      success: true,
      message: `Export as ${params.format.toUpperCase()} generated from local data`,
      data: { message: 'Export generated' },
      requestId: 'req-export-fallback-002',
    };
    }
    throw err;
  }
}
