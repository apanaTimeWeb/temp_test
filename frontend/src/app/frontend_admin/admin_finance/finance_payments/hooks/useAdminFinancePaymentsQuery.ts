'use client';
// DATA FLOW: AdminFinancePaymentsPage -> useAdminFinancePaymentsQuery -> admin_finance_payments_api -> backend.

import {
  ADMIN_FINANCE_PAYMENTS_QUERY_KEYS,
  buildFinancePaymentsScopeKey,
  type AdminFinancePaymentsQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments.query_keys';
import {
  fetchAdminFinancePayments,
  type FetchAdminFinancePaymentsParams,
} from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';

function buildSessionScope(branchId?: string): AdminFinancePaymentsQueryScope {
  const user = getCurrentUser('admin');
  return {
    branchId: branchId ?? 'all',
    libraryId: user?.libraryId ?? null,
    userId: user?.userId ?? null,
    ...(user?.role ? { role: user.role } : {}),
  };
}

/** Owns the module list query while preventing cross-scope placeholderData leaks. */
export default function useAdminFinancePaymentsQuery(params?: FetchAdminFinancePaymentsParams) {
  const scope = buildSessionScope(params?.branchId);
  const scopeKey = buildFinancePaymentsScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);

  return useQuery({
    queryKey: ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list(scope, {
      resource: 'payments',
      status: params?.status,
      mode: params?.mode,
      search: params?.search,
    }),
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: () => fetchAdminFinancePayments(params),
  });
}
