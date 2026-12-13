'use client';
// DATA FLOW: AdminFinancePaymentsPage -> useAdminFinancePaymentsQuery -> admin_finance_payments_api -> backend.

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ADMIN_FINANCE_PAYMENTS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments.query_keys';
import {
  fetchAdminFinancePayments,
  type FetchAdminFinancePaymentsParams,
} from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminFinancePaymentsQuery(params?: FetchAdminFinancePaymentsParams) {
  return useQuery({
    queryKey: ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list(
      { branchId: params?.branchId ?? 'all' },
      {
        resource: 'payments',
        status: params?.status,
        mode: params?.mode,
        search: params?.search,
      },
    ),
    queryFn: () => fetchAdminFinancePayments(params),
    placeholderData: keepPreviousData,
  });
}
