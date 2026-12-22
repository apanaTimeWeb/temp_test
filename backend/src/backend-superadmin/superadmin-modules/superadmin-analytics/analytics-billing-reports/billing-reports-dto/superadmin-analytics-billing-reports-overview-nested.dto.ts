// RESPONSIBILITY: OpenAPI-annotated nested response DTOs for analytics-billing-reports overview (Rule 12, Rule 82A, Rule 116).
// FLOW: OverviewResponseDto -> Swagger OpenAPI schema

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

import type {
  BillingCycle,
  BillingPaymentStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

export class BillingReportPlanWiseIncomeResponseDto {
  @ApiProperty({ example: 'Growth' })
  declare planName: string;

  @ApiProperty({ example: 590000 })
  declare revenueMinor: number;

  @ApiProperty({ example: 12 })
  declare subscriberCount: number;

  @ApiProperty({ example: 54.5 })
  declare percentage: number;
}

export class BillingReportKpisResponseDto {
  @ApiProperty({ example: 590000 })
  declare totalRevenueMinor: number;

  @ApiProperty({ example: 590000 })
  declare mrrMinor: number;

  @ApiProperty({ example: 7080000 })
  declare yrrMinor: number;

  @ApiProperty({ example: 3 })
  declare pendingInvoicesCount: number;

  @ApiProperty({ example: 150000 })
  declare pendingAmountMinor: number;

  @ApiProperty({ example: 1 })
  declare failedPaymentsCount: number;

  @ApiProperty({ example: 49900 })
  declare failedAmountMinor: number;

  @ApiProperty({ example: 1 })
  declare refundsCount: number;

  @ApiProperty({ example: 10000 })
  declare refundAmountMinor: number;

  @ApiProperty({ type: [BillingReportPlanWiseIncomeResponseDto] })
  declare planWiseIncome: BillingReportPlanWiseIncomeResponseDto[];
}

export class BillingReportTrendPointResponseDto {
  @ApiProperty({ example: '2026-06' })
  declare period: string;

  @ApiProperty({ example: 590000 })
  declare collectedMinor: number;

  @ApiProperty({ example: 150000 })
  declare pendingMinor: number;
}

export class BillingReportTableRecordResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ example: 'INV-2026-0001' })
  declare invoiceNumber: string;

  @ApiProperty({ example: 'Central Library' })
  declare libraryName: string;

  @ApiProperty({ example: 'Primary HQ' })
  declare branchName: string;

  @ApiProperty({ example: 'Growth' })
  declare planName: string;

  @ApiProperty({ enum: ['MONTHLY', 'QUARTERLY', 'YEARLY'] })
  declare billingCycle: BillingCycle;

  @ApiProperty({ example: 59000 })
  declare amountMinor: number;

  @ApiProperty({ example: 9000 })
  declare taxMinor: number;

  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES })
  declare paymentStatus: BillingPaymentStatus;

  @ApiProperty({ example: 'UPI' })
  declare paymentMethod: string;

  @ApiProperty({ example: 'TXN-12345' })
  declare transactionId: string;

  @ApiProperty({ example: '2026-06-01T00:00:00.000Z' })
  declare invoiceDate: string;

  @ApiProperty({ example: '2026-06-16' })
  declare dueDate: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2026-06-02T10:15:00.000Z' })
  declare paidAt: string | null;
}

export class BillingReportFilterOptionResponseDto {
  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111' })
  declare id: string;

  @ApiProperty({ example: 'Central Library' })
  declare name: string;
}

export class BillingReportFilterOptionsResponseDto {
  @ApiProperty({ type: [BillingReportFilterOptionResponseDto] })
  declare libraries: BillingReportFilterOptionResponseDto[];

  @ApiProperty({ type: [BillingReportFilterOptionResponseDto] })
  declare branches: BillingReportFilterOptionResponseDto[];

  @ApiProperty({ type: [String] })
  declare plans: string[];

  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES, isArray: true })
  declare paymentStatuses: BillingPaymentStatus[];

  @ApiProperty({ type: [BillingReportFilterOptionResponseDto] })
  declare admins: BillingReportFilterOptionResponseDto[];
}
