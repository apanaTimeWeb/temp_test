// RESPONSIBILITY: Validated filter DTO for analytics-billing-reports queries and report runs (Rule 3, Rule 17, Rule 37, Rule 98).
// FLOW: HTTP Query/Body -> SuperadminValidationPipe -> SuperadminAnalyticsBillingReportsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_DATE_RANGES,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIBRARY_STATUSES,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_OUTPUT_FORMATS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUS_FILTERS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_FIELDS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_ORDERS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

import type {
  BillingDateRange,
  BillingSortOrder,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

const UUID_OR_ALL_REGEX = /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

/**
 * Filter DTO for superadmin billing analytics report queries.
 * Intent: Validate optional libraryId, dateRange/ISO-8601 date bounds, status/plan/search filters, pagination, sorting, and RAG format.
 * Edge Cases: Rejects unknown properties via SuperadminValidationPipe (forbidNonWhitelisted); accepts 'ALL' sentinel for UI dropdowns.
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-billing-reports; status allowlist mirrors DB CHK_libraries_rule_2.
 */
export class SuperadminAnalyticsBillingReportsFilterDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter or ALL' })
  @IsOptional()
  @IsString()
  @Matches(UUID_OR_ALL_REGEX, { message: 'libraryId must be a valid UUIDv4 or ALL' })
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Optional branch filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_BRANCH_TEXT_LENGTH)
  branchId?: string;

  @ApiPropertyOptional({ description: 'Optional plan name filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_FILTER_TEXT_LENGTH)
  plan?: string;

  @ApiPropertyOptional({ description: 'Optional library status filter or ALL', enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIBRARY_STATUSES })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIBRARY_STATUSES)
  status?: string;

  @ApiPropertyOptional({ description: 'Optional admin filter or ALL' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_BRANCH_TEXT_LENGTH)
  adminId?: string;

  @ApiPropertyOptional({ description: 'Optional payment status filter', enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUS_FILTERS })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUS_FILTERS)
  paymentStatus?: string;

  @ApiPropertyOptional({ description: 'Preset date range selector', enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_DATE_RANGES })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_DATE_RANGES)
  dateRange?: BillingDateRange;

  @ApiPropertyOptional({ description: 'Search query by invoice number, library name, or transaction reference' })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_SEARCH_LENGTH)
  searchQuery?: string;

  @ApiPropertyOptional({ description: '1-based page number', default: SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ description: 'Page size (1..100)', default: SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_LIMIT)
  limit?: number = SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Sort column', enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_FIELDS, default: 'invoiceDate' })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_FIELDS)
  sortBy?: string = 'invoiceDate';

  @ApiPropertyOptional({ description: 'Sort direction', enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_ORDERS)
  sortOrder?: BillingSortOrder = 'desc';

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 start timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 end timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Output format projection', enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_OUTPUT_FORMATS, default: 'json' })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_BILLING_REPORTS_OUTPUT_FORMATS)
  format?: 'json' | 'rag' = 'json';
}
