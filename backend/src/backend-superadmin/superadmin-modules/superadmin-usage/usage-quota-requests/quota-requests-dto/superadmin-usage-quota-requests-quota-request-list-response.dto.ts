import type {
  QuotaRequestRecord,
  QuotaRequestsKpiSummary,
} from '../quota-requests-types/superadmin-usage-quota-requests-types.ts';

export class SuperadminUsageQuotaRequestsQuotaRequestListResponseDto {
  declare items: readonly QuotaRequestRecord[];
  declare total: number;
  declare summary: QuotaRequestsKpiSummary;
  declare generatedAt: string;
}
