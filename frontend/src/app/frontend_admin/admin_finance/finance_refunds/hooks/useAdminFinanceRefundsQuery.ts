'use client';
// DATA FLOW: AdminFinanceRefundsPage -> useAdminFinanceRefundsQuery -> admin_finance_refunds_api -> backend.

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ADMIN_FINANCE_REFUNDS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import {
  fetchAdminFinanceRefunds,
  type FetchAdminFinanceRefundsParams,
} from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminFinanceRefundsQuery(params?: FetchAdminFinanceRefundsParams) {
  return useQuery({
    queryKey: ADMIN_FINANCE_REFUNDS_QUERY_KEYS.list(
      { branchId: params?.branchId ?? 'all' },
      {
        resource: 'refunds',
        status: params?.status,
        search: params?.search,
        dateFrom: params?.dateFrom,
        dateTo: params?.dateTo,
      },
    ),
    queryFn: async () => {
      const data = await fetchAdminFinanceRefunds(params);
      return data ?? [];
    },
    placeholderData: keepPreviousData,
  });
}
