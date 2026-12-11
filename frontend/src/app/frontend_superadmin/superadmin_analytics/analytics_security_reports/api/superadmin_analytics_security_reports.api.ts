// api/superadmin_analytics_security_reports.api.ts
// API Service for Superadmin Security Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/config/superadmin_analytics_security_reports.url_config';
import type {
  SecurityReportsOverviewData,
  SuperadminAnalyticsSecurityReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import { SUPERADMIN_SECURITY_REPORTS_SCENARIOS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/mocks/scenarios/superadmin_analytics_security_reports.scenarios';

export async function fetchSecurityReportsOverview(
  filters: SuperadminAnalyticsSecurityReportsFilters
): Promise<ApiResponse<SecurityReportsOverviewData>> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });

  try {
    const res = await apiFetch<SecurityReportsOverviewData>(
      `${SUPERADMIN_ANALYTICS_SECURITY_REPORTS_API.getOverview}?${query.toString()}`
    );
    if (res && typeof res.success === 'boolean') {
      return res;
    }
    if (res && typeof res === 'object') {
      return {
        success: true,
        message: 'OK',
        data: res as unknown as SecurityReportsOverviewData,
        requestId: 'req-security-reports',
      };
    }
    if (isFrontendDemoModeEnabled()) {
      return SUPERADMIN_SECURITY_REPORTS_SCENARIOS.ACTIVE_RECORDS.envelope as ApiResponse<SecurityReportsOverviewData>;
    }
    throw new Error('Unexpected response from analytics endpoint');
  } catch (err) {
    if (isFrontendDemoModeEnabled()) {
      return SUPERADMIN_SECURITY_REPORTS_SCENARIOS.ACTIVE_RECORDS.envelope as ApiResponse<SecurityReportsOverviewData>;
    }
    throw err;
  }
}

export async function requestSecurityReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsSecurityReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string }>> {
  try {
    const res = await apiFetch<{ downloadUrl?: string; message: string }>(
      SUPERADMIN_ANALYTICS_SECURITY_REPORTS_API.exportReport,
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
    if (res && typeof res === 'object') {
      return {
        success: true,
        message: 'OK',
        data: res as unknown as { downloadUrl?: string; message: string },
        requestId: 'req-sec-exp-001',
    };
    }
    throw new Error('Unexpected response from export endpoint');
  } catch (err) {
    if (isFrontendDemoModeEnabled()) {
      return {
      success: true,
      message: `Export as ${params.format.toUpperCase()} prepared from local data`,
      data: { message: 'Export completed' },
      requestId: 'req-sec-exp-fallback-002',
    };
    }
    throw err;
  }
}
