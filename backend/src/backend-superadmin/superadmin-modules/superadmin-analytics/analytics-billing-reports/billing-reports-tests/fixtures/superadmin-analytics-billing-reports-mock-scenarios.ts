// RESPONSIBILITY: Standard 8-state mock scenario catalog for analytics-billing-reports offline tests (Gate 9).
// FLOW: Unit tests & standalone harness -> superadmin-analytics-billing-reports-mock-scenarios.ts

import { HttpStatus } from '@nestjs/common';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

import type { BillingAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

export type BillingReportsMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface BillingReportsMockScenarioEntry {
  readonly statusCode: HttpStatus;
  readonly success: boolean;
  readonly data: BillingAnalyticsReportOverview | null;
  readonly errorCode?: string;
  readonly message: string;
}

const SAMPLE_OVERVIEW: BillingAnalyticsReportOverview = {
  mrrInr: 5900,
  arrInr: 70800,
  paidMinor: '590000',
  totalMinor: '1180000',
  currency: 'INR',
  collectionEfficiencyPercent: 50,
  generatedAt: '2026-06-01T00:00:00.000Z',
  kpis: {
    totalRevenueMinor: 590000,
    mrrMinor: 590000,
    yrrMinor: 7080000,
    pendingInvoicesCount: 1,
    pendingAmountMinor: 590000,
    failedPaymentsCount: 0,
    failedAmountMinor: 0,
    refundsCount: 0,
    refundAmountMinor: 0,
    planWiseIncome: [{ planName: 'Growth', revenueMinor: 590000, subscriberCount: 1, percentage: 100 }],
  },
  revenueTrend: [{ period: '2026-06', collectedMinor: 590000, pendingMinor: 590000 }],
  items: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      invoiceNumber: 'INV-2026-0001',
      libraryName: 'Central Library',
      branchName: 'Primary HQ',
      planName: 'Growth',
      billingCycle: 'MONTHLY',
      amountMinor: 590000,
      taxMinor: 90000,
      paymentStatus: 'PAID',
      paymentMethod: 'UPI',
      transactionId: 'TXN-TEST-001',
      invoiceDate: '2026-06-01T00:00:00.000Z',
      dueDate: '2026-06-16',
      paidAt: '2026-06-02T00:00:00.000Z',
    },
  ],
  totalCount: 1,
  filterOptions: {
    libraries: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Central Library' }],
    branches: [{ id: 'Primary HQ', name: 'Primary HQ' }],
    plans: ['Growth'],
    paymentStatuses: [...SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES],
    admins: [{ id: 'Owner One', name: 'Owner One' }],
  },
};

const EMPTY_OVERVIEW: BillingAnalyticsReportOverview = {
  mrrInr: 0,
  arrInr: 0,
  paidMinor: '0',
  totalMinor: '0',
  currency: 'INR',
  collectionEfficiencyPercent: 0,
  generatedAt: '2026-06-01T00:00:00.000Z',
  kpis: {
    totalRevenueMinor: 0,
    mrrMinor: 0,
    yrrMinor: 0,
    pendingInvoicesCount: 0,
    pendingAmountMinor: 0,
    failedPaymentsCount: 0,
    failedAmountMinor: 0,
    refundsCount: 0,
    refundAmountMinor: 0,
    planWiseIncome: [],
  },
  revenueTrend: [],
  items: [],
  totalCount: 0,
  filterOptions: {
    libraries: [],
    branches: [],
    plans: [],
    paymentStatuses: [...SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES],
    admins: [],
  },
};

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_MOCK_SCENARIOS: Readonly<
  Record<BillingReportsMockScenarioKey, BillingReportsMockScenarioEntry>
> = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    data: SAMPLE_OVERVIEW,
    message: 'Billing analytics overview retrieved successfully.',
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    data: EMPTY_OVERVIEW,
    message: 'Billing analytics overview retrieved successfully.',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    data: null,
    errorCode: 'AUTH.TOKEN.MISSING',
    message: 'Authentication required.',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    data: null,
    errorCode: SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.FORBIDDEN,
    message: SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.FORBIDDEN,
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    data: null,
    errorCode: 'ANALYTICS.BILLING_REPORTS.NOT_FOUND',
    message: 'Requested billing analytics segment was not found.',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    data: null,
    errorCode: SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
    message: SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.INVALID_DATE_RANGE,
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    data: null,
    errorCode: SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
    message: SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    data: null,
    errorCode: 'ANALYTICS.BILLING_REPORTS.TIMEOUT',
    message: 'Billing analytics query timed out.',
  },
};
