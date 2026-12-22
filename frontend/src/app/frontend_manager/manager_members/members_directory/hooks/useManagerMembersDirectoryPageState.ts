'use client';

import { fetchManagerMembersDirectory } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { useManagerMembersDirectoryMutations } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryMutations';
import type {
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

/** DATA FLOW: URL routeIntent + tenant scope -> TanStack Query v5 fetch & mutations -> debounced filters -> page state. */

export type ManagerMembersDirectoryRouteIntent = {
  view?: string;
  id?: string;
  name?: string;
  phone?: string;
  smartId?: string;
  seat?: string;
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
};

function resolveProfileQuery(intent: ManagerMembersDirectoryRouteIntent): string {
  return (intent.id ?? intent.smartId ?? intent.name ?? intent.phone ?? '').trim();
}

/** Manages live backend query state, URL search param sync, and 300ms debounced filtering for the directory. */
export function useManagerMemberDirectoryPageState(routeIntent: ManagerMembersDirectoryRouteIntent = {}) {
  const tErrors = useTranslations('manager.manager_member_directory.errors');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tenantScope: ManagerMembersDirectoryTenantScope = useMemo(() => ({ tenantId: routeIntent.tenantId ?? null, branchId: routeIntent.branchId ?? null, userId: routeIntent.userId ?? null }), [routeIntent.tenantId, routeIntent.branchId, routeIntent.userId]);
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
      setProfileSearch((routeIntent.id ?? routeIntent.smartId ?? routeIntent.name ?? routeIntent.phone ?? '').trim());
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

  const directoryQuery = useQuery({
    queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.list(tenantScope, {}),
    staleTime: 30_000,
    queryFn: async () => {
      let res: Awaited<ReturnType<typeof fetchManagerMembersDirectory>>;
      try {
        res = await fetchManagerMembersDirectory();
      } catch (err) {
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
      return mapManagerDirectoryRows(res.data);
    },
  });

  const members = directoryQuery.data ?? EMPTY_MEMBERS;
  const { updateMember, updateMemberStatus, graduateMember, isMutating } = useManagerMembersDirectoryMutations(tenantScope);

  const filteredMembers = useMemo(() => {
    let filtered = members;
    if (activeTab === 'Active Members') filtered = filtered.filter((m) => m.status === 'Active');
    if (activeTab === 'Expired Members') filtered = filtered.filter((m) => m.status === 'Expired');
    if (activeTab === 'Suspended Members') filtered = filtered.filter((m) => m.status === 'Suspended');
    if (debouncedSearchQuery) {
      const q = debouncedSearchQuery.toLowerCase();
      filtered = filtered.filter((m) => (
        m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) ||
        Boolean(m.phone?.toLowerCase().includes(q)) || Boolean(m.email?.toLowerCase().includes(q)) ||
        Boolean(m.smartId?.toLowerCase().includes(q)) || Boolean(m.seat?.toLowerCase().includes(q))
      ));
    }
    return filtered;
  }, [activeTab, members, debouncedSearchQuery]);

  const profileMember = useMemo(() => {
    const q = debouncedProfileSearch.trim().toLowerCase();
    if (!q) return members[0] ?? null;
    const exactId = members.find((r) => r.id.toLowerCase() === q || r.smartId?.toLowerCase() === q);
    if (exactId) return exactId;
    const cleanDigits = q.replace(/\D/g, '');
    if (cleanDigits.length >= 4) {
      const exactPhone = members.find((r) => r.phone?.replace(/\D/g, '').includes(cleanDigits));
      if (exactPhone) return exactPhone;
    }
    return members.find((r) => r.id.toLowerCase().startsWith(q))
      ?? members.find((r) => r.name.toLowerCase().includes(q))
      ?? members.find((r) => `${r.id} ${r.name}`.toLowerCase().includes(q))
      ?? null;
  }, [members, debouncedProfileSearch]);

  return {
    activeTab, setActiveTab, searchQuery, setSearchQuery, debouncedSearchQuery,
    profileSearch, setProfileSearch, members, filteredMembers, profileMember,
    updateMember, updateMemberStatus, graduateMember, isLoading: directoryQuery.isPending,
    isError: directoryQuery.isError,
    error: directoryQuery.isError ? (directoryQuery.error instanceof DirectoryRequestError ? directoryQuery.error.message : tErrors('LOAD_FAILED')) : null,
    refetch: directoryQuery.refetch, isMutating,
  };
}
