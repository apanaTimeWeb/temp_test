// RESPONSIBILITY: TanStack Query v5 server-state hook for users directory with session scope & 300ms debounce.
// DATA FLOW: SuperadminUsersDirectoryPageClient -> useSuperadminUsersDirectoryData -> API -> backend controller.

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '@/lib/auth';
import { fetchUsersDirectory } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import {
  SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS,
  type UsersDirectoryQueryScope,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.query_keys';
import { useSuperadminUsersDirectoryMutations } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryMutations';
import type { UsersDirectorySummaryContract } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';

export interface UseSuperadminUsersDirectoryParams {
  search?: string;
  role?: string;
  status?: string;
  twoFactor?: 'all' | 'enabled' | 'disabled';
  branch?: string;
  page?: number;
  limit?: number;
  showToast: (msg: string) => void;
}

const EMPTY_SUMMARY: UsersDirectorySummaryContract = {
  totalUsers: 0,
  activeCount: 0,
  lockedCount: 0,
  twoFactorEnabledCount: 0,
  superAdminCount: 0,
};

function readSessionScope(): UsersDirectoryQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminUsersDirectoryData(params: UseSuperadminUsersDirectoryParams) {
  const {
    search = '', role = 'all', status = 'all', twoFactor = 'all',
    branch = 'all', page = 1, limit = 10, showToast,
  } = params;
  const scope = useMemo(() => readSessionScope(), []);

  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const queryFilters = useMemo(
    () => ({ search: debouncedSearch, role, status, twoFactor, branch, page, limit }),
    [debouncedSearch, role, status, twoFactor, branch, page, limit],
  );

  const directoryQuery = useQuery({
    queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.scopedList(scope, queryFilters),
    queryFn: () => fetchUsersDirectory(queryFilters),
    placeholderData: keepPreviousData,
  });

  const users = directoryQuery.data?.items ?? [];
  const total = directoryQuery.data?.total ?? users.length;
  const summary = directoryQuery.data?.summary ?? EMPTY_SUMMARY;
  const errorMessage = directoryQuery.error instanceof Error
    ? directoryQuery.error.message
    : directoryQuery.error ? 'Failed to load users directory' : null;
  const mutations = useSuperadminUsersDirectoryMutations({ showToast });

  return {
    users, total, summary,
    isLoading: directoryQuery.isLoading,
    isRefreshing: directoryQuery.isFetching && !directoryQuery.isLoading,
    isError: directoryQuery.isError,
    errorMessage,
    refetch: () => directoryQuery.refetch(),
    saveUser: mutations.saveUser,
    toggleUserStatus: mutations.toggleUserStatus,
    deleteUser: mutations.deleteUser,
    recordWhatsappDispatch: mutations.recordWhatsappDispatch,
    isRecordingWhatsapp: mutations.isRecordingWhatsapp,
  };
}
