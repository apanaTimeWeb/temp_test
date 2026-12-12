import {
  fetchManagerMembersDirectory,
  updateManagerMemberProfile,
} from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { getManagerMembersDirectoryDemoSnapshot } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.demo_data';
import type { ManagerMembersDirectoryRecord, ManagerMembersDirectoryTab } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { mapManagerDirectoryRows } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMapper';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Feature-owned inputs/state -> hook result for its caller; no backend/API flow is inferred without source evidence. */

/** Owns the member-directory filters and query-driven profile selection state. */
export type ManagerMembersDirectoryRouteIntent = { view?: string; id?: string; name?: string; phone?: string; smartId?: string; seat?: string };

function resolveProfileQuery(intent: ManagerMembersDirectoryRouteIntent): string {
  return (intent.id ?? intent.smartId ?? intent.name ?? intent.phone ?? '').trim();
}

export function useManagerMemberDirectoryPageState(routeIntent: ManagerMembersDirectoryRouteIntent = {}) {
  const hasProfileIntent = routeIntent.view === 'profile' || routeIntent.view === 'edit';
  const [activeTab, setActiveTab] = useState<ManagerMembersDirectoryTab>(hasProfileIntent ? 'Member Profile' : 'All Members');
  const [searchQuery, setSearchQuery] = useState(routeIntent.seat ? routeIntent.seat.trim() : '');
  const [profileSearch, setProfileSearch] = useState(hasProfileIntent ? resolveProfileQuery(routeIntent) : 'LIB-001');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);
  const [debouncedProfileSearch, setDebouncedProfileSearch] = useState(profileSearch);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 300);
    return () => window.clearTimeout(timeout);
  }, [searchQuery]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedProfileSearch(profileSearch), 300);
    return () => window.clearTimeout(timeout);
  }, [profileSearch]);

  useEffect(() => {
    if (routeIntent.seat) {
      setActiveTab('All Members');
      setSearchQuery(routeIntent.seat.trim());
    } else if (routeIntent.view === 'profile' || routeIntent.view === 'edit') {
      setActiveTab('Member Profile');
      setProfileSearch(resolveProfileQuery(routeIntent));
    } else if (routeIntent.view === undefined) {
      setActiveTab('All Members');
      setProfileSearch('LIB-001');
    }
  }, [routeIntent.view, routeIntent.id, routeIntent.name, routeIntent.phone, routeIntent.smartId, routeIntent.seat]);

  const isDemoMode = isFrontendDemoModeEnabled();
  const [members, setMembers] = useState<ManagerMembersDirectoryRecord[]>(() =>
    isDemoMode ? getManagerMembersDirectoryDemoSnapshot() : [],
  );

  const loadDirectory = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerMembersDirectory();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load members directory', { id: 'members-directory-load-error' });
        return;
      }
      setMembers(mapManagerDirectoryRows(res.data));
    } catch (err) {
      if (isActive && !isActive()) return;
      setMembers([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load members directory', {
        id: 'members-directory-load-error',
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadDirectory(() => active);
    return () => { active = false; };
  }, [isDemoMode, loadDirectory]);

  const updateMember = useCallback(async (updatedMember: ManagerMembersDirectoryRecord) => {
    if (!isDemoMode && updatedMember.id) {
      try {
        const res = await updateManagerMemberProfile(
          updatedMember.id,
          { name: updatedMember.name, phone: updatedMember.phone, email: updatedMember.email },
          createIdempotencyKey(),
        );
        if (!res.success) {
          toast.error(res.message || 'Failed to update member profile', { id: 'members-directory-update-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update member profile', {
          id: 'members-directory-update-error',
        });
        return;
      }
    }
    setMembers((prev) => prev.map((m) => (m.id === updatedMember.id ? updatedMember : m)));
    if (!isDemoMode) void loadDirectory();
  }, [isDemoMode, loadDirectory]);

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

  return { activeTab, setActiveTab, searchQuery, setSearchQuery, profileSearch, setProfileSearch, members, filteredMembers, profileMember, updateMember };
}
