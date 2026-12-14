// RESPONSIBILITY: Query filter DTO for billing-transactions-ledger.
// FLOW: HTTP GET -> SuperadminValidationPipe -> SuperadminBillingTransactionsLedgerFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

/**
 * Query filter DTO for superadmin payment transactions ledger projections.
 */
export class SuperadminBillingTransactionsLedgerFilterDto {
  @ApiPropertyOptional({
    description: 'Filter transactions by settlement status.',
    enum: ['Success', 'Failed', 'Refunded', 'Pending'],
    example: 'Success',
  })
  @IsOptional()
  @IsIn(['Success', 'Failed', 'Refunded', 'Pending'])
  status?: 'Success' | 'Failed' | 'Refunded' | 'Pending';

  @ApiPropertyOptional({
    description: 'Filter transactions by payment gateway.',
    enum: ['Razorpay', 'Stripe', 'Cashfree', 'Dynamic UPI QR'],
    example: 'Razorpay',
  })
  @IsOptional()
  @IsIn(['Razorpay', 'Stripe', 'Cashfree', 'Dynamic UPI QR'])
  gateway?: 'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR';

  @ApiPropertyOptional({
    description: 'Filter transactions by payment method.',
    enum: ['UPI', 'Card', 'Netbanking', 'Direct Transfer'],
    example: 'UPI',
  })
  @IsOptional()
  @IsIn(['UPI', 'Card', 'Netbanking', 'Direct Transfer'])
  method?: 'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer';

  @ApiPropertyOptional({
    description: 'Optional response format selector (e.g. rag for markdown projection).',
    enum: ['json', 'rag'],
    example: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
