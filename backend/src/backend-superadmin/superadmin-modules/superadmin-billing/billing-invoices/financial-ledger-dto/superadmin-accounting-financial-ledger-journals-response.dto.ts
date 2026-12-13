// RESPONSIBILITY: OpenAPI-annotated response DTOs for accounting-financial-ledger journal queries (Rule 12, Rule 82A, Rule 94, Rule 116).
// FLOW: SuperadminAccountingFinancialLedgerQueryService -> SuperadminAccountingFinancialLedgerJournalsResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import type { PaginationMeta } from '@/core/types/pagination.types.js';

/**
 * Single platform ledger journal summary item returned by the query endpoint.
 * Intent: Expose balanced debit/credit minor-unit totals and ISO-4217 currency per Rule 109.
 * Edge Cases: Minor units are serialized as strings to preserve PostgreSQL BIGINT precision.
 * Side Effects: None.
 * AI Notes: Read-only response shape.
 */
export class SuperadminAccountingFinancialLedgerJournalSummaryDto {
  @ApiProperty({ format: 'uuid' })
  declare journalId: string;

  @ApiProperty({ format: 'uuid' })
  declare libraryId: string;

  @ApiProperty({ example: 'INVOICE' })
  declare referenceType: string;

  @ApiProperty({ example: 'INV-2026-0001' })
  declare referenceId: string;

  @ApiProperty({ example: '590000', description: 'Total debit amount in minor units (BIGINT string)' })
  declare totalDebitMinor: string;

  @ApiProperty({ example: '590000', description: 'Total credit amount in minor units (BIGINT string)' })
  declare totalCreditMinor: string;

  @ApiProperty({ example: 'INR', minLength: 3, maxLength: 3 })
  declare currency: string;

  @ApiProperty({ format: 'date-time' })
  declare postedAt: string;
}

/**
 * Paginated response DTO for platform financial ledger journal listing.
 * Intent: Provide journal items, balanced count, and canonical PaginationMeta.
 * Edge Cases: Empty result sets return items=[] and total=0.
 * Side Effects: None.
 * AI Notes: Wrapped by ResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAccountingFinancialLedgerJournalsResponseDto {
  @ApiProperty({ type: Number })
  declare total: number;

  @ApiProperty({ type: [SuperadminAccountingFinancialLedgerJournalSummaryDto] })
  declare items: readonly SuperadminAccountingFinancialLedgerJournalSummaryDto[];

  @ApiProperty({ type: Number })
  declare balancedCount: number;

  @ApiProperty({
    type: 'object',
    properties: {
      total: { type: 'number' },
      page: { type: 'number' },
      limit: { type: 'number' },
      totalPages: { type: 'number' },
      hasNextPage: { type: 'boolean' },
      hasPrevPage: { type: 'boolean' },
    },
  })
  declare meta: PaginationMeta;
}
