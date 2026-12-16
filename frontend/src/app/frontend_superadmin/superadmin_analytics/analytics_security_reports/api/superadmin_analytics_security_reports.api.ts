// api/superadmin_analytics_security_reports.api.ts
// API Service for Superadmin Security Reports

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/config/superadmin_analytics_security_reports.url_config';
import {
  securityReportExportResponseSchema,
  securityReportsOverviewSchema,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/schemas/superadmin_analytics_security_reports.schemas';
import type {
  SecurityReportsOverviewData,
  SuperadminAnalyticsSecurityReportsFilters,
  ExportFormatType,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';

export async function fetchSecurityReportsOverview(
  filters: SuperadminAnalyticsSecurityReportsFilters
): Promise<ApiResponse<SecurityReportsOverviewData>> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });

  const res = await apiFetch<SecurityReportsOverviewData>(
    `${SUPERADMIN_ANALYTICS_SECURITY_REPORTS_API.getOverview}?${query.toString()}`
  );
  if (res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new Error(res.message || 'Failed to fetch security reports overview');
    }
    if (res.data !== undefined) {
      const parsed = securityReportsOverviewSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid security reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = securityReportsOverviewSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid security reports response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return {
      success: true,
      message: 'OK',
      data: parsed.data,
      requestId: 'req-security-reports',
    };
  }
  throw new Error('Unexpected response from analytics endpoint');
}

export async function requestSecurityReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsSecurityReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string; report?: SecurityReportsOverviewData }>> {
  const res = await apiFetch<{ downloadUrl?: string; message: string; report?: SecurityReportsOverviewData }>(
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
    if (!res.success) {
      throw new Error(res.message || 'Failed to export security report');
    }
    if (res.data !== undefined) {
      const parsed = securityReportExportResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new Error(`Invalid security report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  if (res && typeof res === 'object') {
    const parsed = securityReportExportResponseSchema.safeParse(res);
    if (!parsed.success) {
      throw new Error(`Invalid security report export response: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return {
      success: true,
      message: 'OK',
      data: parsed.data,
      requestId: 'req-sec-exp-001',
    };
  }
  throw new Error('Unexpected response from export endpoint');
}
