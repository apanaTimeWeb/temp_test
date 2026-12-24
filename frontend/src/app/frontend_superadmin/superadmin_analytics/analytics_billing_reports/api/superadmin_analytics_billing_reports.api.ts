// api/superadmin_analytics_billing_reports.api.ts
// API Service for Billing Reports

import { apiFetch, ApiResponseError, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';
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
      throw new ApiResponseError(res.message || 'Failed to fetch billing reports overview', {
        errorCode: 'errorCode' in res ? res.errorCode : undefined,
        statusCode: 'statusCode' in res ? res.statusCode : StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: 'requestId' in res ? res.requestId : undefined,
        validationErrors: 'validationErrors' in res ? res.validationErrors : undefined,
      });
    }
    if (res.data !== undefined) {
      const parsed = billingReportsOverviewSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new ApiResponseError('Invalid billing reports response contract', {
          errorCode: 'CLIENT.CONTRACT_MISMATCH',
          statusCode: StatusCodes.BAD_GATEWAY,
        });
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  throw new ApiResponseError('Unexpected response envelope from billing reports endpoint', {
    errorCode: 'CLIENT.ENVELOPE_INVALID',
    statusCode: StatusCodes.BAD_GATEWAY,
  });
}

export async function requestBillingReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsBillingReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string; report?: BillingReportsOverviewData }>> {
  const { idempotencyKey, format, filters } = params;
  const res = await apiFetch<{ downloadUrl?: string; message: string; report?: BillingReportsOverviewData }>(
    SUPERADMIN_ANALYTICS_BILLING_REPORTS_API.exportReport,
    {
      method: 'POST',
      idempotencyKey,
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ format, filters }),
    }
  );
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new ApiResponseError(res.message || 'Failed to export billing report', {
        errorCode: 'errorCode' in res ? res.errorCode : undefined,
        statusCode: 'statusCode' in res ? res.statusCode : StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: 'requestId' in res ? res.requestId : undefined,
        validationErrors: 'validationErrors' in res ? res.validationErrors : undefined,
      });
    }
    if (res.data !== undefined) {
      const parsed = billingReportExportResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new ApiResponseError('Invalid billing report export response', {
          errorCode: 'CLIENT.CONTRACT_MISMATCH',
          statusCode: StatusCodes.BAD_GATEWAY,
        });
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  throw new ApiResponseError('Unexpected response envelope from export endpoint', {
    errorCode: 'CLIENT.ENVELOPE_INVALID',
    statusCode: StatusCodes.BAD_GATEWAY,
  });
}
