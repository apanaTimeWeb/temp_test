// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-invoice-list-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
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
  @ApiProperty()
  declare generatedAt: string;
}
