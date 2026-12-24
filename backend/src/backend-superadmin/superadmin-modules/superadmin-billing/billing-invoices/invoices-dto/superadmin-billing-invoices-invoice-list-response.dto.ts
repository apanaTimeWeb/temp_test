// RESPONSIBILITY: Request/response contract for billing-invoices (invoice list response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesInvoiceListQueryService | SuperadminBillingInvoicesRagMapper | SuperadminBillingInvoicesResponseMapper -> SuperadminBillingInvoicesInvoiceListResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { PaginationMeta } from '@/core/types/pagination.types.js';

import type {
  SuperadminBillingInvoiceRecord,
  SuperadminBillingInvoicesKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export class SuperadminBillingInvoicesInvoiceListResponseDto {
  @ApiProperty()
  declare items: readonly SuperadminBillingInvoiceRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiProperty()
  declare summary: SuperadminBillingInvoicesKpiSummary;
  @ApiProperty({ required: false })
  meta?: PaginationMeta;
  @ApiProperty()
  declare generatedAt: string;
}
