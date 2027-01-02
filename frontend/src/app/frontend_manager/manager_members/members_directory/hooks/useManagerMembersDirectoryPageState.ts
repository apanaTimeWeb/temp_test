'use client';

import { fetchManagerMembersDirectory, fetchManagerMembersDirectoryEditOptions } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { useManagerMembersDirectoryMutations } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryMutations';
import type {
  ManagerMembersDirectoryTab,
  ManagerMembersDirectoryTenantScope,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import {
  DirectoryRequestError,
  extractDirectoryErrorMeta,
  isDirectoryActionable4xx,
  resolveDirectoryErrorKey,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import {
  buildDirectoryListParams,
  mapManagerDirectoryRows,
  parseDirectoryMetaSummary,
  resolveDirectoryProfileQuery,
  type ManagerDirectoryFilterInput,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMapper';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

const EMPTY_MEMBERS: ReturnType<typeof mapManagerDirectoryRows> = [];

/** DATA FLOW: URL routeIntent + server filters + tenant scope -> TanStack Query v5 paginated fetch -> page state. */

export type ManagerMembersDirectoryRouteIntent = {
  view?: string; id?: string; name?: string; phone?: string; smartId?: string; seat?: string;
  tenantId?: string | null; branchId?: string | null; userId?: string | null;
};

export type ManagerMembersDirectoryServerFilterState = ManagerDirectoryFilterInput;

/** Manages live backend paginated query state, URL search param sync, and 300ms debounced filtering for the directory. */
export function useManagerMemberDirectoryPageState(
  routeIntent: ManagerMembersDirectoryRouteIntent = {},
  serverFilters: ManagerMembersDirectoryServerFilterState = {},
) {
  const tErrors = useTranslations('manager.manager_member_directory.errors');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tenantScope: ManagerMembersDirectoryTenantScope = useMemo(
    () => ({ tenantId: routeIntent.tenantId ?? null, branchId: routeIntent.branchId ?? null, userId: routeIntent.userId ?? null }),
    [routeIntent.tenantId, routeIntent.branchId, routeIntent.userId],
  );
  const hasProfileIntent = routeIntent.view === 'profile' || routeIntent.view === 'edit';
  const [activeTab, setActiveTab] = useState<ManagerMembersDirectoryTab>(hasProfileIntent ? 'Member Profile' : 'All Members');
  const [searchQuery, setSearchQueryState] = useState((routeIntent.seat ?? searchParams?.get('q') ?? '').trim());
  const [profileSearch, setProfileSearch] = useState(hasProfileIntent ? resolveDirectoryProfileQuery(routeIntent) : '');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);
  const [debouncedProfileSearch, setDebouncedProfileSearch] = useState(profileSearch);
  useEffect(() => { const timeout = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 300); return () => window.clearTimeout(timeout); }, [searchQuery]);
  useEffect(() => { const timeout = window.setTimeout(() => setDebouncedProfileSearch(profileSearch), 300); return () => window.clearTimeout(timeout); }, [profileSearch]);
  const { view: routeView, id: routeId, name: routeName, phone: routePhone, smartId: routeSmartId, seat: routeSeat } = routeIntent;
  useEffect(() => {
    if (routeSeat) { setActiveTab('All Members'); setSearchQueryState(routeSeat.trim()); }
    else if (routeView === 'profile' || routeView === 'edit') {
      setActiveTab('Member Profile');
      setProfileSearch(resolveDirectoryProfileQuery({ id: routeId, name: routeName, phone: routePhone, smartId: routeSmartId }));
    }
  }, [routeView, routeId, routeName, routePhone, routeSmartId, routeSeat]);
  const setSearchQuery = useCallback((val: string) => {
    setSearchQueryState(val);
    if (!pathname) return;
    const next = new URLSearchParams(searchParams?.toString() ?? '');
    if (val.trim()) next.set('q', val.trim()); else next.delete('q');
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const listParams = useMemo(
    () => buildDirectoryListParams(activeTab, activeTab === 'Member Profile' ? debouncedProfileSearch : debouncedSearchQuery, serverFilters),
    [activeTab, debouncedProfileSearch, debouncedSearchQuery, serverFilters],
  );

  const optionsQuery = useQuery({
    queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.editOptions(tenantScope),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerMembersDirectoryEditOptions();
      if (!res.success) {
        logger.warn('Failed to fetch members directory filter options', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        return { plans: [], shifts: [] };
      }
      return res.data;
    },
  });

  const directoryQuery = useQuery({
    queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.list(tenantScope, listParams),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let res: Awaited<ReturnType<typeof fetchManagerMembersDirectory>>;
      try { res = await fetchManagerMembersDirectory(listParams); } catch (err) {
        const meta = extractDirectoryErrorMeta(err);
        const safeMsg = tErrors(resolveDirectoryErrorKey(meta.statusCode, meta.errorCode, 'LOAD_FAILED'));
        logger.warn('Members directory query threw an error', { isErrorInstance: err instanceof Error, ...meta });
        toast.error(safeMsg, { id: 'members-directory-load-error' });
        throw new DirectoryRequestError(safeMsg, meta.statusCode, meta.errorCode);
      }
      if (!res.success) {
        const fallback = tErrors(resolveDirectoryErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'));
        const safeMsg = isDirectoryActionable4xx(res.statusCode, res.errorCode) ? resolveSafeApiErrorMessage(res.message, res.statusCode, fallback) : fallback;
        logger.warn('Failed to fetch members directory', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        toast.error(safeMsg, { id: 'members-directory-load-error' });
        throw new DirectoryRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      const items = mapManagerDirectoryRows(res.data);
      const { total, summary } = parseDirectoryMetaSummary(res.meta, items.length);
      return { items, total, summary };
    },
  });

  const members = directoryQuery.data?.items ?? EMPTY_MEMBERS;
  const serverTotal = directoryQuery.data?.total ?? members.length;
  const serverSummary = directoryQuery.data?.summary ?? null;
  const catalogPlanNames = useMemo(() => (optionsQuery.data?.plans ?? []).map((p) => p.name).filter(Boolean), [optionsQuery.data?.plans]);
  const catalogShiftNames = useMemo(() => (optionsQuery.data?.shifts ?? []).map((s) => s.name).filter(Boolean), [optionsQuery.data?.shifts]);
  const { updateMember, updateMemberStatus, graduateMember, isMutating } = useManagerMembersDirectoryMutations(tenantScope);
  const profileMember = useMemo(() => {
    const q = debouncedProfileSearch.trim().toLowerCase();
    if (!q) return members[0] ?? null;
    return members.find((r) => r.id.toLowerCase() === q || r.smartId?.toLowerCase() === q)
      ?? members.find((r) => r.name.toLowerCase().includes(q)) ?? members[0] ?? null;
  }, [members, debouncedProfileSearch]);

  return {
    activeTab, setActiveTab, searchQuery, setSearchQuery, debouncedSearchQuery,
    profileSearch, setProfileSearch, members, filteredMembers: members, serverTotal, serverSummary, catalogPlanNames, catalogShiftNames, profileMember, tenantScope,
    updateMember, updateMemberStatus, graduateMember, isLoading: directoryQuery.isPending,
    isError: directoryQuery.isError,
    error: directoryQuery.isError ? (directoryQuery.error instanceof DirectoryRequestError ? directoryQuery.error.message : tErrors('LOAD_FAILED')) : null,
    refetch: directoryQuery.refetch, isMutating,
  };
}
