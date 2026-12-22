// RESPONSIBILITY: Render the route loading skeleton for superadmin_billing/billing_invoices (leaf-local, zero cross-imports).
// FLOW: App Router pending state -> loading.tsx -> SuperadminBillingInvoicesListSkeleton -> route content when ready.
import SuperadminBillingInvoicesListSkeleton from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesListSkeleton';

export default function ModuleLoading() {
  return <SuperadminBillingInvoicesListSkeleton />;
}
