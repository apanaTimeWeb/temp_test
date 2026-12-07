import type {
  SuperadminBillingInvoiceRecord,
  SuperadminBillingInvoicesKpiSummary,
} from '../invoices-types/superadmin-billing-invoices-types.ts';

export class SuperadminBillingInvoicesInvoiceListResponseDto {
  declare items: readonly SuperadminBillingInvoiceRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SuperadminBillingInvoicesKpiSummary;
  declare generatedAt: string;
}
