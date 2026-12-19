'use client';
// DATA FLOW: members_directory route/container -> this hook -> admin_members_directory_api -> backend.

import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import { fetchAdminMembersDirectory } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import { fetchAdminMembersDirectoryOptions } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import {
  ADMIN_MEMBERS_DETAIL_NAVIGATION,
  ADMIN_MEMBERS_DIRECTORY_NAVIGATION,
  resolveAdminMembersDirectoryView,
} from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import { useAdminMembersDirectoryDerived } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryDerived';
import { useAdminMembersDirectoryMutations } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryMutations';
import type {
  AdminMembersDetailTab,
  AdminMembersDirectoryTab,
  AdminMembersMember,
} from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

export default function useAdminMembersDirectoryMain() {
  const { selectedBranchId, selectedBranch, branches } = useAdminBranch();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams?.get('view') ?? null;
  const [localActiveTab, setLocalActiveTab] = useState<AdminMembersDirectoryTab>(() =>
    resolveAdminMembersDirectoryView(requestedTab),
  );
  const [viewingMember, setViewingMember] = useState<AdminMembersMember | null>(null);
  const [editingMember, setEditingMember] = useState<AdminMembersMember | null>(null);
  const [detailTab, setDetailTab] = useState<AdminMembersDetailTab>('profile');

  useEffect(() => {
    if (requestedTab) setLocalActiveTab(resolveAdminMembersDirectoryView(requestedTab));
  }, [requestedTab]);

  const scope = useMemo(() => ({ branchId: selectedBranchId ?? 'all' }), [selectedBranchId]);

  const membersQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminMembersDirectory(selectedBranchId, { limit: 100 }),
    placeholderData: keepPreviousData,
  });

  const optionsQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.options(scope),
    queryFn: () => fetchAdminMembersDirectoryOptions(selectedBranchId),
    staleTime: 60_000,
  });

  const liveMembers: readonly AdminMembersMember[] = membersQuery.data ?? [];
  const memberOptions = optionsQuery.data ?? { plans: [], shifts: [], seats: [], lockers: [] };

  const setActiveTab = useCallback(
    (tab: AdminMembersDirectoryTab) => {
      setLocalActiveTab(tab);
      if (!pathname || !router?.push) return;
      const next = new URLSearchParams(searchParams?.toString() ?? '');
      next.set('view', tab);
      router.push(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const mutations = useAdminMembersDirectoryMutations({
    selectedBranch,
    branches,
    setActiveTab,
    setViewingMember,
    setEditingMember,
  });

  const derived = useAdminMembersDirectoryDerived(liveMembers, branches);

  return {
    activeTab: localActiveTab,
    setActiveTab,
    viewingMember,
    setViewingMember,
    detailTab,
    setDetailTab,
    mainNav: ADMIN_MEMBERS_DIRECTORY_NAVIGATION,
    detailNav: ADMIN_MEMBERS_DETAIL_NAVIGATION,
    dummyMembers: liveMembers,
    membersQuery,
    memberOptions,
    editingMember,
    setEditingMember,
    demoCategories: derived.categories,
    demoDepartments: derived.departments,
    demoRenewals: derived.renewals,
    createDemoCategory: derived.createCategory,
    createDemoDepartment: derived.createDepartment,
    recordDemoRenewalReminder: derived.recordRenewalReminder,
    handleAction: (_action: string, member: AdminMembersMember) => setEditingMember(member),
    openMemberDetails: (member: AdminMembersMember) => {
      setViewingMember(member);
      setDetailTab('profile');
    },
    ...mutations,
  } as const;
}
