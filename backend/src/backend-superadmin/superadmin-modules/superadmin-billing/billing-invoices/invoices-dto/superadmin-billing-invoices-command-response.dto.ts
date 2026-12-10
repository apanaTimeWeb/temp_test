// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-command-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export class SuperadminBillingInvoicesCommandResponseDto {
  @ApiProperty()
  declare success: boolean;
  @ApiProperty()
  declare operation: string;
  @ApiProperty()
  declare invoice: SuperadminBillingInvoiceRecord;
  @ApiProperty()
  declare idempotencyKey: string | null;
  @ApiProperty()
  declare eventType: string;
  @ApiProperty()
  declare occurredAt: string;
}
