'use client';
// DATA FLOW: staff_directory route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { fetchAdminStaffDirectory } from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import {
  ADMIN_STAFF_DIRECTORY_QUERY_KEYS,
  buildStaffDirectoryScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { ADMIN_STAFF_DIRECTORY_NAVIGATION } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import { useAdminStaffDirectoryMutations } from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectoryMutations';
import type {
  AdminStaffDirectoryManager,
  AdminStaffDirectoryTab,
} from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryManagerDetailTab } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { resolveAdminStaffDirectoryErrorMessage } from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export default function useAdminStaffDirectory() {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('view');
  const activeTab: AdminStaffDirectoryTab = ADMIN_STAFF_DIRECTORY_NAVIGATION.some((item) => item.id === requestedTab)
    ? (requestedTab as AdminStaffDirectoryTab)
    : 'all';
  const setActiveTab = useCallback((tab: AdminStaffDirectoryTab) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set('view', tab);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const [viewingManager, setViewingManager] = useState<AdminStaffDirectoryManager | null>(null);
  const [managerDetailTab, setManagerDetailTab] = useState<AdminStaffDirectoryManagerDetailTab>('overview');
  const [dateFrom, setDateFromState] = useState(() => searchParams.get('dateFrom') ?? '');
  const [dateTo, setDateToState] = useState(() => searchParams.get('dateTo') ?? '');
  const setDateFilter = useCallback((key: 'dateFrom' | 'dateTo', val: string) => {
    if (key === 'dateFrom') setDateFromState(val);
    else setDateToState(val);
    const next = new URLSearchParams(searchParams.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const { selectedBranch, selectedBranchId, isAllBranches, branches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUserTenantId ?? null;
  const scope = useMemo(
    () => ({ role: currentUser?.role ?? 'admin', libraryId, branchId: selectedBranchId ?? 'all', userId: currentUserId }),
    [currentUser?.role, currentUserId, libraryId, selectedBranchId],
  );
  const scopeKey = buildStaffDirectoryScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);

  const fmtErr = useCallback((err: unknown, key: string) => resolveAdminStaffDirectoryErrorMessage(err, {
    network: t('ERROR_NETWORK'),
    timeout: t('ERROR_TIMEOUT'),
    quotaExceeded: t('ERROR_QUOTA_LIMIT_EXCEEDED'),
    subscriptionSuspended: t('ERROR_SUBSCRIPTION_SUSPENDED'),
    subscriptionExpired: t('ERROR_SUBSCRIPTION_EXPIRED'),
    generic: t(key),
  }), [t]);

  const managersQuery = useQuery({
    queryKey: [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.list(scope), { dateFrom: dateFrom || null, dateTo: dateTo || null }],
    queryFn: () => fetchAdminStaffDirectory(selectedBranchId, dateFrom || undefined, dateTo || undefined),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
  });
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const rawManagers = useMemo(() => managersQuery.data ?? [], [managersQuery.data]);
  const managers = useMemo(() => {
    if (isAllBranches || !selectedBranch) return rawManagers;
    return rawManagers.filter((m) => Boolean(m.branchId) && m.branchId!.toLowerCase() === selectedBranch.id.toLowerCase());
  }, [rawManagers, isAllBranches, selectedBranch]);

  const mutations = useAdminStaffDirectoryMutations({
    managers,
    selectedBranchId: selectedBranch?.id,
    firstBranchId: branches[0]?.id,
    viewingManagerId: viewingManager?.id ?? null,
    setActiveTab,
    setViewingManager,
    fmtErr,
  });

  const openManagerDetails = (manager: AdminStaffDirectoryManager) => {
    setViewingManager(manager);
    setManagerDetailTab('overview');
  };
  const managerCounts = useMemo(() => ({
    all: managers.length,
    active: managers.filter((m) => m.status === 'Active').length,
    suspended: managers.filter((m) => m.status === 'Suspended').length,
    deactivated: managers.filter((m) => m.status === 'Deactivated').length,
  }), [managers]);
  const loadErrorMessage = managersQuery.isError ? fmtErr(managersQuery.error, 'LOAD_ERROR') : '';

  return {
    activeTab,
    setActiveTab,
    viewingManager,
    setViewingManager,
    managerDetailTab,
    setManagerDetailTab,
    navItems: ADMIN_STAFF_DIRECTORY_NAVIGATION,
    managers,
    dummyManagers: managers,
    managerCounts,
    isLoading: managersQuery.isPending,
    hasLoadError: managersQuery.isError,
    loadErrorMessage,
    retryLoadManagers: managersQuery.refetch,
    dateFrom,
    dateTo,
    setDateFrom: (val: string) => setDateFilter('dateFrom', val),
    setDateTo: (val: string) => setDateFilter('dateTo', val),
    ...mutations,
    openManagerDetails,
  } as const;
}
