import AdminAccountsFinancialReportsMain from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsMain';
import FeatureLoading from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/loading';
import { Suspense } from 'react';

export default function AdminAccountsFinancialReportsRoute() {
  return (
    <Suspense fallback={<FeatureLoading />}>
      <AdminAccountsFinancialReportsMain />
    </Suspense>
  );
}
