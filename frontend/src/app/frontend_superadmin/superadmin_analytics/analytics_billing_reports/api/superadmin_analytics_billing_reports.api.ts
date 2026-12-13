// api/superadmin_analytics_billing_reports.api.ts
// API Service for Billing Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/config/superadmin_analytics_billing_reports.url_config';
import type {
  BillingReportsOverviewData,
  SuperadminAnalyticsBillingReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';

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
    throw new Error('Unexpected response from billing reports endpoint');
  } catch (err) {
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
      if (!res.success) {
        throw new Error(res.message || 'Failed to export billing report');
      }
      return res;
    }
    throw new Error('Unexpected response from export endpoint');
  } catch (err) {
    throw err;
  }
}
