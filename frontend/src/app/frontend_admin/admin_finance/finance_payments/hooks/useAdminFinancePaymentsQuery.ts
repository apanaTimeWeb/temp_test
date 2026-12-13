'use client';
// DATA FLOW: AdminFinancePaymentsPage -> useAdminFinancePaymentsQuery -> admin_finance_payments_api -> backend.

import { ADMIN_FINANCE_PAYMENTS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments.query_keys';
import { fetchAdminFinancePayments } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { useQuery } from '@tanstack/react-query';

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminFinancePaymentsQuery() {
  return useQuery({
    queryKey: ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list({ resource: 'payments' }),
    queryFn: () => fetchAdminFinancePayments(),
  });
}
