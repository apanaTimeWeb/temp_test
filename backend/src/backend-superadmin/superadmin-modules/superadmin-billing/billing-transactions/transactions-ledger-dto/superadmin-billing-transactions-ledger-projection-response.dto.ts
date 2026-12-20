// RESPONSIBILITY: Request/response contract for billing-transactions-ledger (projection response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingTransactionsLedgerQueryService | SuperadminBillingTransactionsLedgerResponseMapper -> SuperadminBillingTransactionsLedgerProjectionResponseDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
  SuperadminPaymentTransactionRecord,
  TransactionsLedgerProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export class SuperadminPaymentTransactionItemDto implements SuperadminPaymentTransactionRecord {
  @ApiProperty({ example: 'TXN-0001' })
  declare id: string;

  @ApiProperty({ example: 'INV-2026-0001' })
  declare invoiceId: string;

  @ApiProperty({ example: 'City Central Library' })
  declare tenant: string;

  @ApiProperty({ example: '2026-12-11' })
  declare date: string;

  @ApiProperty({ example: 17700 })
  declare amount: number;

  @ApiProperty({ example: 354 })
  declare fee: number;

  @ApiProperty({ example: 17346 })
  declare netAmount: number;

  @ApiProperty({ enum: ['UPI', 'Card', 'Netbanking', 'Direct Transfer'], example: 'UPI' })
  declare method: 'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer';

  @ApiProperty({ enum: ['Razorpay', 'Stripe', 'Cashfree', 'Dynamic UPI QR'], example: 'Razorpay' })
  declare gateway: 'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR';

  @ApiProperty({ example: '' })
  declare utr: string;

  @ApiProperty({ enum: ['Success', 'Failed', 'Refunded', 'Pending'], example: 'Pending' })
  declare status: 'Success' | 'Failed' | 'Refunded' | 'Pending';

  @ApiPropertyOptional({ example: 'INSUFFICIENT_FUNDS' })
  declare failureReason?: string;
}

export class SuperadminTransactionsLedgerProjectionDto implements TransactionsLedgerProjection {
  @ApiProperty({ example: 1 })
  declare totalTransactions: number;

  @ApiProperty({ example: 0 })
  declare successCount: number;

  @ApiProperty({ example: 0 })
  declare failedCount: number;

  @ApiProperty({ example: 0 })
  declare refundedCount: number;

  @ApiProperty({ example: 0 })
  declare grossAmount: number;

  @ApiProperty({ example: 0 })
  declare totalFees: number;

  @ApiProperty({ example: 0 })
  declare netSettledAmount: number;

  @ApiProperty({ type: [SuperadminPaymentTransactionItemDto] })
  declare items: readonly SuperadminPaymentTransactionRecord[];
}

export class SuperadminBillingTransactionsLedgerProjectionResponseDto {
  @ApiProperty({ type: SuperadminTransactionsLedgerProjectionDto })
  declare projection: TransactionsLedgerProjection;

  @ApiProperty({ example: '2026-12-19T19:00:00.000Z' })
  declare generatedAt: string;
}
