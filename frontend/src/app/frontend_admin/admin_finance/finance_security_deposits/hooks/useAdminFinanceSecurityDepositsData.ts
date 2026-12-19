'use client';
// RESPONSIBILITY: Query state and row mapping for admin_finance/finance_security_deposits.
// DATA FLOW: AdminFinanceSecurityDepositsPage -> useAdminFinanceSecurityDepositsData -> admin_finance_security_deposits.api -> backend.

import {
  fetchAdminSecurityDeposits,
  type FetchAdminSecurityDepositsParams,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import {
  ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS,
  buildSecurityDepositsScopeKey,
  type AdminFinanceSecurityDepositsQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.query_keys';
import { useAdminFinanceSecurityDepositsMutations } from '@/app/frontend_admin/admin_finance/finance_security_deposits/hooks/useAdminFinanceSecurityDepositsMutations';
import { mapDepositRow } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsMapper';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';

function buildSessionScope(branchId?: string): AdminFinanceSecurityDepositsQueryScope {
  const user = getCurrentUser('admin');
  return {
    branchId: branchId ?? 'all',
    libraryId: user?.libraryId ?? null,
    userId: user?.userId ?? null,
    ...(user?.role ? { role: user.role } : {}),
  };
}

export function useAdminFinanceSecurityDepositsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  filters?: Omit<FetchAdminSecurityDepositsParams, 'branchId'>,
) {
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildSecurityDepositsScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);

  const depositsQuery = useQuery({
    queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list(scope, {
      dateFrom: filters?.dateFrom,
      dateTo: filters?.dateTo,
      status: filters?.status,
      search: filters?.search,
    }),
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: () =>
      fetchAdminSecurityDeposits({
        branchId: selectedBranchId,
        dateFrom: filters?.dateFrom,
        dateTo: filters?.dateTo,
        status: filters?.status,
        search: filters?.search,
        limit: filters?.limit ?? 100,
      }),
  });

  const { depositsList, depositUuidMap } = useMemo(() => {
    const rows = depositsQuery.data ?? [];
    const uuidMap: Record<number, string> = {};
    const mapped = rows.map((raw, idx) =>
      mapDepositRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap),
    );
    return { depositsList: mapped, depositUuidMap: uuidMap };
  }, [depositsQuery.data, selectedBranchName]);

  const { isMutating, confirmRefund, confirmDeduction } = useAdminFinanceSecurityDepositsMutations(
    scope,
    depositUuidMap,
  );

  return {
    depositsList,
    isLoading: depositsQuery.isPending,
    isError: depositsQuery.isError,
    error: depositsQuery.error,
    isMutating,
    refetch: depositsQuery.refetch,
    confirmRefund,
    confirmDeduction,
  };
}
