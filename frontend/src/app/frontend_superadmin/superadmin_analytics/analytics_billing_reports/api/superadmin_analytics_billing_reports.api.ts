// api/superadmin_analytics_billing_reports.api.ts
// API Service for Billing Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/config/superadmin_analytics_billing_reports.url_config';
import type {
  BillingReportsOverviewData,
  SuperadminAnalyticsBillingReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { SUPERADMIN_BILLING_REPORTS_SCENARIOS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/mocks/scenarios/superadmin_analytics_billing_reports.scenarios';

export async function fetchBillingReportsOverview(
  filters: SuperadminAnalyticsBillingReportsFilters
): Promise<ApiResponse<BillingReportsOverviewData>> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });

  try {
    const res = await apiFetch<BillingReportsOverviewData>(
      `${SUPERADMIN_ANALYTICS_BILLING_REPORTS_API.getOverview}?${query.toString()}`
    );
    if (res && typeof res.success === 'boolean') {
      return res;
    }
    if (res && typeof res === 'object') {
      return {
        success: true,
        message: 'OK',
        data: res as unknown as BillingReportsOverviewData,
        requestId: 'req-billing-reports',
      };
    }
    if (isFrontendDemoModeEnabled()) {
      return SUPERADMIN_BILLING_REPORTS_SCENARIOS.ACTIVE_RECORDS.envelope as ApiResponse<BillingReportsOverviewData>;
    }
    throw new Error('Unexpected response from billing reports endpoint');
  } catch (err) {
    if (isFrontendDemoModeEnabled()) {
      return SUPERADMIN_BILLING_REPORTS_SCENARIOS.ACTIVE_RECORDS.envelope as ApiResponse<BillingReportsOverviewData>;
    }
    throw err;
  }
}

export async function requestBillingReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsBillingReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string }>> {
  try {
    const res = await apiFetch<{ downloadUrl?: string; message: string }>(
      SUPERADMIN_ANALYTICS_BILLING_REPORTS_API.exportReport,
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
        requestId: 'req-billing-exp-001',
    };
    }
    throw new Error('Unexpected response from export endpoint');
  } catch (err) {
    if (isFrontendDemoModeEnabled()) {
      return {
      success: true,
      message: `Export as ${params.format.toUpperCase()} prepared from local data`,
      data: { message: 'Export completed' },
      requestId: 'req-billing-exp-fallback-002',
    };
    }
    throw err;
  }
}
