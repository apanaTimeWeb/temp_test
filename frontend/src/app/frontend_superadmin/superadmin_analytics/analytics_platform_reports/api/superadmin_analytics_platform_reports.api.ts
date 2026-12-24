// api/superadmin_analytics_platform_reports.api.ts
// API Service for Platform Reports conforming to ApiResponse<T> contract

import { apiFetch, ApiResponseError, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';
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
  filters: SuperadminAnalyticsPlatformReportsFilters,
): Promise<ApiResponse<PlatformReportsOverviewData>> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });

  const res = await apiFetch<PlatformReportsOverviewData>(
    `${SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API.getOverview}?${query.toString()}`,
  );
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new ApiResponseError(res.message || 'Failed to fetch platform reports overview', {
        errorCode: 'errorCode' in res ? res.errorCode : undefined,
        statusCode: 'statusCode' in res ? res.statusCode : StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: 'requestId' in res ? res.requestId : undefined,
        validationErrors: 'validationErrors' in res ? res.validationErrors : undefined,
      });
    }
    if (res.data !== undefined) {
      const parsed = platformReportsOverviewSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new ApiResponseError('Invalid platform reports response contract', {
          errorCode: 'CLIENT.CONTRACT_MISMATCH',
          statusCode: StatusCodes.BAD_GATEWAY,
        });
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  throw new ApiResponseError('Unexpected response envelope from platform reports endpoint', {
    errorCode: 'CLIENT.ENVELOPE_INVALID',
    statusCode: StatusCodes.BAD_GATEWAY,
  });
}

export async function requestPlatformReportExport(params: {
  format: ExportFormatType;
  filters: SuperadminAnalyticsPlatformReportsFilters;
  idempotencyKey: string;
}): Promise<ApiResponse<{ downloadUrl?: string; message: string; report?: PlatformReportsOverviewData }>> {
  const { idempotencyKey, format, filters } = params;
  const res = await apiFetch<{ downloadUrl?: string; message: string; report?: PlatformReportsOverviewData }>(
    SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API.exportReport,
    {
      method: 'POST',
      idempotencyKey,
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ format, filters }),
    },
  );
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (!res.success) {
      throw new ApiResponseError(res.message || 'Failed to export platform report', {
        errorCode: 'errorCode' in res ? res.errorCode : undefined,
        statusCode: 'statusCode' in res ? res.statusCode : StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: 'requestId' in res ? res.requestId : undefined,
        validationErrors: 'validationErrors' in res ? res.validationErrors : undefined,
      });
    }
    if (res.data !== undefined) {
      const parsed = platformReportExportResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new ApiResponseError('Invalid platform report export response', {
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
