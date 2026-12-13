'use client';
// DATA FLOW: AdminFinanceRefundsPage -> useAdminFinanceRefundsQuery -> admin_finance_refunds_api -> backend.

import { ADMIN_FINANCE_REFUNDS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import { fetchAdminFinanceRefunds } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import { useQuery } from '@tanstack/react-query';

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminFinanceRefundsQuery() {
  return useQuery({
    queryKey: ADMIN_FINANCE_REFUNDS_QUERY_KEYS.list({ resource: 'refunds' }),
    queryFn: async () => {
      const data = await fetchAdminFinanceRefunds();
      return data ?? [];
    },
  });
}
