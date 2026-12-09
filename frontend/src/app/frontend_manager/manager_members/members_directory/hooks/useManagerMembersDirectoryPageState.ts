import { getManagerMembersDirectoryDemoSnapshot } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.demo_data';
import type { ManagerMembersDirectoryRecord,ManagerMembersDirectoryTab } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { apiFetch } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect,useMemo,useState } from 'react';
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
  // Dependency rationale: debounce the general directory search independently (300ms) so rapid edits do not trigger repeated filtering.
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 300);
    return () => window.clearTimeout(timeout);
  }, [searchQuery]);
  // Dependency rationale: debounce profile search independently (300ms) because it has a separate field and result intent.
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedProfileSearch(profileSearch), 300);
    return () => window.clearTimeout(timeout);
  }, [profileSearch]);

  // Dependency rationale: synchronize the active tab and profile query with the current route intent; every route field used below is in the dependency list.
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
    isDemoMode ? getManagerMembersDirectoryDemoSnapshot() : []
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void apiFetch<unknown>('/api/v1/manager/members/directory', { method: 'GET' })
      .then((res) => {
        if (!active || !res.success) return;
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const mapped: ManagerMembersDirectoryRecord[] = rows.map((raw) => {
          const r = raw as Record<string, unknown>;
          const st = String(r.status ?? 'ACTIVE').trim().toUpperCase();
          const status: ManagerMembersDirectoryRecord['status'] =
            st === 'EXPIRED'
              ? 'Expired'
              : st === 'SUSPENDED'
                ? 'Suspended'
                : st === 'BLOCKED'
                  ? 'Blocked'
                  : st === 'ON_LEAVE'
                    ? 'On Leave'
                    : 'Active';
          return {
            id: String(r.id ?? ''),
            smartId: r.memberCode ? String(r.memberCode) : r.smartId ? String(r.smartId) : undefined,
            name: String(r.name ?? 'Member'),
            phone: String(r.phone ?? '—'),
            email: String(r.email ?? '—'),
            type: String(r.planName ?? r.type ?? r.category ?? 'Standard'),
            status,
            joinDate: String(r.joinDate ?? '').slice(0, 10),
            expiryDate: String(r.expiryDate ?? '').slice(0, 10),
            seat: r.seatNumber ? String(r.seatNumber) : r.seat ? String(r.seat) : undefined,
            shift: r.shiftName ? String(r.shiftName) : r.shift ? String(r.shift) : undefined,
            floor: r.floor ? String(r.floor) : undefined,
            locker: r.lockerNumber ? String(r.lockerNumber) : r.locker ? String(r.locker) : undefined,
          };
        });
        setMembers(mapped);
      })
      .catch(() => {
        if (active) setMembers([]);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const updateMember = async (updatedMember: ManagerMembersDirectoryRecord) => {
    setMembers((prev) => prev.map((m) => (m.id === updatedMember.id ? updatedMember : m)));
    if (isDemoMode || !updatedMember.id) return;
    try {
      await apiFetch<unknown>(`/api/v1/manager/members/directory/${encodeURIComponent(updatedMember.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updatedMember.name,
          phone: updatedMember.phone,
          email: updatedMember.email,
          status: updatedMember.status,
        }),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update member profile');
    }
  };

  const filteredMembers = useMemo(() => {
    let filtered = members;
    if (activeTab === 'Active Members') filtered = filtered.filter((member) => member.status === 'Active');
    if (activeTab === 'Expired Members') filtered = filtered.filter((member) => member.status === 'Expired');
    if (activeTab === 'Suspended Members') filtered = filtered.filter((member) => member.status === 'Suspended');
    if (debouncedSearchQuery) {
      const normalizedQuery = debouncedSearchQuery.toLowerCase();
      filtered = filtered.filter((member) => (
        member.name.toLowerCase().includes(normalizedQuery) ||
        member.id.toLowerCase().includes(normalizedQuery) ||
        (member.phone && member.phone.toLowerCase().includes(normalizedQuery)) ||
        (member.email && member.email.toLowerCase().includes(normalizedQuery)) ||
        (member.smartId && member.smartId.toLowerCase().includes(normalizedQuery)) ||
        (member.seat && member.seat.toLowerCase().includes(normalizedQuery))
      ));
    }
    return filtered;
  }, [activeTab, members, debouncedSearchQuery]);

  const profileMember = useMemo(() => {
    const q = debouncedProfileSearch.trim().toLowerCase();
    if (!q) return members[0] ?? null;
    const exactId = members.find((r) => r.id.toLowerCase() === q || (r.smartId && r.smartId.toLowerCase() === q));
    if (exactId) return exactId;
    const cleanDigits = q.replace(/\D/g, '');
    if (cleanDigits.length >= 4) {
      const exactPhone = members.find((r) => r.phone && r.phone.replace(/\D/g, '').includes(cleanDigits));
      if (exactPhone) return exactPhone;
    }
    const idPrefix = members.find((r) => r.id.toLowerCase().startsWith(q));
    if (idPrefix) return idPrefix;
    const nameMatch = members.find((r) => r.name.toLowerCase().includes(q));
    if (nameMatch) return nameMatch;
    return members.find((r) => `${r.id} ${r.name}`.toLowerCase().includes(q)) ?? null;
  }, [members, debouncedProfileSearch]);

  return { activeTab, setActiveTab, searchQuery, setSearchQuery, profileSearch, setProfileSearch, members, filteredMembers, profileMember, updateMember };
}
