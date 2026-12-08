import type {
  SuperadminBillingInvoiceRecord,
  SuperadminBillingInvoicesKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export class SuperadminBillingInvoicesInvoiceListResponseDto {
  declare items: readonly SuperadminBillingInvoiceRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SuperadminBillingInvoicesKpiSummary;
  declare generatedAt: string;
}
