import type {
  QuotaRequestRecord,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

export class SuperadminUsageQuotaRequestsQuotaRequestListResponseDto {
  declare items: readonly QuotaRequestRecord[];
  declare total: number;
  declare summary: QuotaRequestsKpiSummary;
  declare generatedAt: string;
}
