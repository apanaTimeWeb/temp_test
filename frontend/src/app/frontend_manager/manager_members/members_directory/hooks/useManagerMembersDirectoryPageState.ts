'use client';

import { fetchManagerMembersDirectory } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { useManagerMembersDirectoryMutations } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryMutations';
import type {
  ManagerMembersDirectoryQueryParams,
  ManagerMembersDirectoryTab,
  ManagerMembersDirectoryTenantScope,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import {
  DirectoryRequestError,
  extractDirectoryErrorMeta,
  resolveDirectoryErrorKey,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import { mapManagerDirectoryRows } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMapper';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const EMPTY_MEMBERS: ReturnType<typeof mapManagerDirectoryRows> = [];

/** DATA FLOW: URL routeIntent + server filters + tenant scope -> TanStack Query v5 paginated fetch -> page state. */

export type ManagerMembersDirectoryRouteIntent = {
  view?: string; id?: string; name?: string; phone?: string; smartId?: string; seat?: string;
  tenantId?: string | null; branchId?: string | null; userId?: string | null;
};

export type ManagerMembersDirectoryServerFilterState = {
  page?: number; limit?: number; plan?: string; shift?: string; gender?: string; expiringWithinDays?: number;
};

function resolveProfileQuery(intent: ManagerMembersDirectoryRouteIntent): string {
  return (intent.id ?? intent.smartId ?? intent.name ?? intent.phone ?? '').trim();
}

function mapTabToBackendStatus(tab: ManagerMembersDirectoryTab): string | undefined {
  if (tab === 'Active Members') return 'ACTIVE';
  if (tab === 'Expired Members') return 'EXPIRED';
  if (tab === 'Suspended Members') return 'SUSPENDED';
  return undefined;
}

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
  const [profileSearch, setProfileSearch] = useState(hasProfileIntent ? resolveProfileQuery(routeIntent) : '');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);
  const [debouncedProfileSearch, setDebouncedProfileSearch] = useState(profileSearch);
  useEffect(() => { const timeout = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 300); return () => window.clearTimeout(timeout); }, [searchQuery]);
  useEffect(() => { const timeout = window.setTimeout(() => setDebouncedProfileSearch(profileSearch), 300); return () => window.clearTimeout(timeout); }, [profileSearch]);
  useEffect(() => {
    if (routeIntent.seat) { setActiveTab('All Members'); setSearchQueryState(routeIntent.seat.trim()); }
    else if (routeIntent.view === 'profile' || routeIntent.view === 'edit') {
      setActiveTab('Member Profile');
      setProfileSearch(resolveProfileQuery(routeIntent));
    }
  }, [routeIntent.view, routeIntent.id, routeIntent.name, routeIntent.phone, routeIntent.smartId, routeIntent.seat]);
  const setSearchQuery = useCallback((val: string) => {
    setSearchQueryState(val);
    if (!pathname) return;
    const next = new URLSearchParams(searchParams?.toString() ?? '');
    if (val.trim()) next.set('q', val.trim()); else next.delete('q');
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const listParams: ManagerMembersDirectoryQueryParams = useMemo(() => {
    const q = (activeTab === 'Member Profile' ? debouncedProfileSearch : debouncedSearchQuery).trim();
    const status = mapTabToBackendStatus(activeTab);
    return {
      page: Math.max(1, serverFilters.page ?? 1),
      limit: Math.min(100, Math.max(1, serverFilters.limit ?? 10)),
      ...(q ? { search: q } : {}),
      ...(status ? { status } : {}),
      ...(serverFilters.plan && serverFilters.plan !== 'all' ? { plan: serverFilters.plan } : {}),
      ...(serverFilters.shift && serverFilters.shift !== 'all' ? { shift: serverFilters.shift } : {}),
      ...(serverFilters.gender && serverFilters.gender !== 'all' ? { gender: serverFilters.gender } : {}),
      ...(serverFilters.expiringWithinDays !== undefined ? { expiringWithinDays: serverFilters.expiringWithinDays } : {}),
    };
  }, [activeTab, debouncedProfileSearch, debouncedSearchQuery, serverFilters.expiringWithinDays, serverFilters.gender, serverFilters.limit, serverFilters.page, serverFilters.plan, serverFilters.shift]);

  const directoryQuery = useQuery({
    queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.list(tenantScope, listParams),
    staleTime: 30_000,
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
        const safeMsg = tErrors(resolveDirectoryErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'));
        logger.warn('Failed to fetch members directory', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        toast.error(safeMsg, { id: 'members-directory-load-error' });
        throw new DirectoryRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      const items = mapManagerDirectoryRows(res.data);
      const rawTotal = (res.meta as { total?: number } | undefined)?.total;
      return { items, total: typeof rawTotal === 'number' && Number.isFinite(rawTotal) ? rawTotal : items.length };
    },
  });

  const members = directoryQuery.data?.items ?? EMPTY_MEMBERS;
  const serverTotal = directoryQuery.data?.total ?? members.length;
  const { updateMember, updateMemberStatus, graduateMember, isMutating } = useManagerMembersDirectoryMutations(tenantScope);
  const profileMember = useMemo(() => {
    const q = debouncedProfileSearch.trim().toLowerCase();
    if (!q) return members[0] ?? null;
    return members.find((r) => r.id.toLowerCase() === q || r.smartId?.toLowerCase() === q)
      ?? members.find((r) => r.name.toLowerCase().includes(q)) ?? members[0] ?? null;
  }, [members, debouncedProfileSearch]);

  return {
    activeTab, setActiveTab, searchQuery, setSearchQuery, debouncedSearchQuery,
    profileSearch, setProfileSearch, members, filteredMembers: members, serverTotal, profileMember, tenantScope,
    updateMember, updateMemberStatus, graduateMember, isLoading: directoryQuery.isPending,
    isError: directoryQuery.isError,
    error: directoryQuery.isError ? (directoryQuery.error instanceof DirectoryRequestError ? directoryQuery.error.message : tErrors('LOAD_FAILED')) : null,
    refetch: directoryQuery.refetch, isMutating,
  };
}
