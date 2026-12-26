'use client';
// DATA FLOW: AdminFinanceRefundsPage -> useAdminFinanceRefundsQuery -> admin_finance_refunds_api -> backend.

import {
  ADMIN_FINANCE_REFUNDS_QUERY_KEYS,
  buildFinanceRefundsScopeKey,
  type AdminFinanceRefundsQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import {
  fetchAdminFinanceRefunds,
  type FetchAdminFinanceRefundsParams,
} from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

function buildSessionScope(branchId?: string): AdminFinanceRefundsQueryScope {
  const user = getCurrentUser('admin');
  return {
    branchId: branchId ?? 'all',
    libraryId: user?.libraryId ?? null,
    userId: user?.userId ?? null,
    ...(user?.role ? { role: user.role } : {}),
  };
}

/** Owns the module list query while preventing cross-scope placeholderData leaks. */
export default function useAdminFinanceRefundsQuery(params?: FetchAdminFinanceRefundsParams) {
  const scope = buildSessionScope(params?.branchId);
  const scopeKey = buildFinanceRefundsScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);
  const isSameScope = prevScopeKeyRef.current === scopeKey;

  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  return useQuery({
    queryKey: ADMIN_FINANCE_REFUNDS_QUERY_KEYS.list(scope, {
      resource: 'refunds',
      status: params?.status,
      search: params?.search,
      dateFrom: params?.dateFrom,
      dateTo: params?.dateTo,
    }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
    queryFn: async () => {
      const data = await fetchAdminFinanceRefunds(params);
      return data ?? [];
    },
  });
}
