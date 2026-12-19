'use client';
// RESPONSIBILITY: Own security-accounts TanStack Query v5 state and delegate mutations cleanly (<=150 lines).

import { useState, useEffect, useContext, useMemo } from 'react';
import { QueryClient, QueryClientContext, keepPreviousData, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import { fetchSecurityAccountUsers } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  extractUsersPage, readRolesSessionScope, type SecurityAccountsSummary,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsPageExtractors';
import { useSuperadminUserSecurityMutations } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/hooks/useSuperadminUserSecurityMutations';

export type { SecurityAccountsSummary };

const FALLBACK_QUERY_CLIENT = new QueryClient({ defaultOptions: { queries: { retry: false } } });

export function useSuperadminUserAccountsSecurity(initialAccounts: UserSecurityAccount[] = []) {
  const hostQueryClient = useContext(QueryClientContext);
  const queryClient = hostQueryClient ?? FALLBACK_QUERY_CLIENT;
  const scope = useMemo(() => readRolesSessionScope(), []);
  const isInitialSeeded = initialAccounts.length > 0;

  const [userAccounts, setUserAccounts] = useState<UserSecurityAccount[]>(initialAccounts);
  const [userAccountsSearch, setUserAccountsSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [userAccountsStatus, setUserAccountsStatus] = useState<'all' | 'active' | 'locked'>('all');
  const [userAccountsPage, setUserAccountsPage] = useState(0);
  const [userAccountsPageSize, setUserAccountsPageSize] = useState(10);
  const [totalUserAccounts, setTotalUserAccounts] = useState(initialAccounts.length);
  const [userAccountsSummary, setUserAccountsSummary] = useState<SecurityAccountsSummary | undefined>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(userAccountsSearch.trim()), 300);
    return () => clearTimeout(timer);
  }, [userAccountsSearch]);

  const queryFilters = useMemo(
    () => ({ search: debouncedSearch, status: userAccountsStatus, page: userAccountsPage + 1, limit: userAccountsPageSize }),
    [debouncedSearch, userAccountsStatus, userAccountsPage, userAccountsPageSize],
  );

  const usersQuery = useQuery(
    {
      queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.scopedUsersList(scope, queryFilters),
      enabled: !isInitialSeeded,
      placeholderData: keepPreviousData,
      queryFn: async () => {
        const res = await fetchSecurityAccountUsers(queryFilters);
        if (!res.success) throw new Error(res.message || 'Failed to load user security accounts');
        return extractUsersPage(res);
      },
    },
    queryClient,
  );

  useEffect(() => {
    if (isInitialSeeded || !usersQuery.data) return;
    setUserAccounts(usersQuery.data.items);
    setTotalUserAccounts(usersQuery.data.total);
    if (usersQuery.data.summary) setUserAccountsSummary(usersQuery.data.summary);
  }, [isInitialSeeded, usersQuery.data]);

  useEffect(() => {
    if (usersQuery.isError && usersQuery.error) {
      toast.error('Failed to load user security accounts', {
        id: 'superadmin:users_roles_permissions:users-load-error',
      });
    }
  }, [usersQuery.isError, usersQuery.error]);

  const mutations = useSuperadminUserSecurityMutations({ queryClient, userAccounts, setUserAccounts });

  return {
    userAccounts, setUserAccounts, userAccountsSearch, setUserAccountsSearch,
    userAccountsStatus, setUserAccountsStatus, userAccountsPage, setUserAccountsPage,
    userAccountsPageSize, setUserAccountsPageSize, totalUserAccounts, userAccountsSummary,
    refetchUserAccounts: usersQuery.refetch, ...mutations,
  };
}
