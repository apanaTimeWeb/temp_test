// RESPONSIBILITY: Module-local types for superadmin_billing/billing_revenue_reports.
export interface OverdueTenantRecord {
  id: string;
  tenant: string;
  invoiceId: string;
  daysOverdue: number;
  amount: number;
  contact: string;
  phone: string;
}
