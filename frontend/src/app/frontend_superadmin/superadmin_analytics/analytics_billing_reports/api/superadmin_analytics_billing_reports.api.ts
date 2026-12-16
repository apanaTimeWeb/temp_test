// api/superadmin_analytics_billing_reports.api.ts
// API Service for Billing Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/config/superadmin_analytics_billing_reports.url_config';
import {
  billingReportExportResponseSchema,
  billingReportsOverviewSchema,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/schemas/superadmin_analytics_billing_reports.schemas';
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

  const res = await apiFetch<BillingReportsOverviewData>(
    `${SUPERADMIN_ANALYTICS_BILLING_REPORTS_API.getOverview}?${query.toString()}`
  );
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new Error(res.message || 'Failed to fetch billing reports overview');
    }
    if (res.data !== undefined) {
      const parsed = billingReportsOverviewSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid billing reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = billingReportsOverviewSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid billing reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { success: true, message: '', data: parsed.data, requestId: '' };
  }
  throw new Error('Unexpected response from billing reports endpoint');
}

export async function requestBillingReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsBillingReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string; report?: BillingReportsOverviewData }>> {
  const res = await apiFetch<{ downloadUrl?: string; message: string; report?: BillingReportsOverviewData }>(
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
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new Error(res.message || 'Failed to export billing report');
    }
    if (res.data !== undefined) {
      const parsed = billingReportExportResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid billing report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = billingReportExportResponseSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid billing report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { success: true, message: '', data: parsed.data, requestId: '' };
  }
  throw new Error('Unexpected response from export endpoint');
}
