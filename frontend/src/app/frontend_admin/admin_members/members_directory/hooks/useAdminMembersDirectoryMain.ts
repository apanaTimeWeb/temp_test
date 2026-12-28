'use client';
// DATA FLOW: members_directory route/container -> this hook -> admin_members_directory_api -> backend.

import {
  ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS,
  buildMembersScopeKey,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import { fetchAdminMembersDirectory } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import { fetchAdminMembersDirectoryOptions } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import {
  ADMIN_MEMBERS_DETAIL_NAVIGATION,
  ADMIN_MEMBERS_DIRECTORY_NAVIGATION,
  resolveAdminMembersDirectoryView,
} from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import { useAdminMembersDirectoryDerived } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryDerived';
import { useAdminMembersDirectoryMutations } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryMutations';
import { sanitizeMemberPrefillParams } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryFormHelpers';
import type {
  AdminMembersDetailTab,
  AdminMembersDirectoryTab,
  AdminMembersMember,
} from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export default function useAdminMembersDirectoryMain() {
  const { selectedBranchId, selectedBranch, branches } = useAdminBranch();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams?.get('view') ?? null;
  const requestedMemberId = searchParams?.get('id') ?? null;
  const requestedName = searchParams?.get('name') ?? null;
  const requestedPhone = searchParams?.get('phone') ?? null;
  const requestedEnquiryId = searchParams?.get('enquiryId') ?? null;
  const requestedBranchId = searchParams?.get('branchId') ?? null;
  const prefillMember = useMemo(
    () => sanitizeMemberPrefillParams({
      view: requestedTab,
      name: requestedName,
      phone: requestedPhone,
      enquiryId: requestedEnquiryId,
      branchId: requestedBranchId,
    }),
    [requestedTab, requestedName, requestedPhone, requestedEnquiryId, requestedBranchId],
  );
  const [localActiveTab, setLocalActiveTab] = useState<AdminMembersDirectoryTab>(() =>
    resolveAdminMembersDirectoryView(requestedTab),
  );
  const [viewingMember, setViewingMember] = useState<AdminMembersMember | null>(null);
  const [editingMember, setEditingMember] = useState<AdminMembersMember | null>(null);
  const [detailTab, setDetailTab] = useState<AdminMembersDetailTab>('profile');

  useEffect(() => {
    if (requestedTab) setLocalActiveTab(resolveAdminMembersDirectoryView(requestedTab));
  }, [requestedTab]);

  const currentUser = getCurrentUser('admin');
  const scope = useMemo(
    () => ({
      libraryId: currentUser?.libraryId ?? selectedBranch?.libraryId ?? null,
      branchId: selectedBranchId ?? 'all',
      userId: currentUser?.userId ?? 'anon',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, selectedBranch?.libraryId, selectedBranchId],
  );
  const scopeKey = buildMembersScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);
  const isSameScope = prevScopeKeyRef.current === scopeKey;
  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const membersQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminMembersDirectory(selectedBranchId, { limit: 100, maxPages: 50 }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
  });
  const editMemberUuid = editingMember?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(editingMember.id) ? editingMember.id : undefined;
  const optionsQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.options(scope, editMemberUuid),
    queryFn: () => fetchAdminMembersDirectoryOptions(selectedBranchId, editMemberUuid),
    staleTime: 60_000,
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
  });

  const liveMembers = useMemo<readonly AdminMembersMember[]>(() => membersQuery.data ?? [], [membersQuery.data]);
  const memberOptions = optionsQuery.data ?? { plans: [], shifts: [], seats: [], lockers: [] };

  useEffect(() => {
    if (!requestedMemberId || liveMembers.length === 0) return;
    if (viewingMember?.id === requestedMemberId) return;
    const match = liveMembers.find((m) => m.id === requestedMemberId || m.memberCode === requestedMemberId);
    if (match) setViewingMember(match);
  }, [requestedMemberId, liveMembers, viewingMember?.id]);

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
    memberOptions,
    prefillMember,
    setActiveTab,
    setViewingMember,
    setEditingMember,
  });

  const derived = useAdminMembersDirectoryDerived(liveMembers, branches, scope, isSameScope);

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
    prefillMember,
    demoCategories: derived.categories,
    demoDepartments: derived.departments,
    demoRenewals: derived.renewals,
    createDemoCategory: derived.createCategory,
    createDemoDepartment: derived.createDepartment,
    deleteDemoCategory: derived.deleteCategory,
    deleteDemoDepartment: derived.deleteDepartment,
    recordDemoRenewalReminder: derived.recordRenewalReminder,
    handleAction: (_action: string, member: AdminMembersMember) => setEditingMember(member),
    openMemberDetails: (member: AdminMembersMember) => {
      setViewingMember(member);
      setDetailTab('profile');
    },
    ...mutations,
  } as const;
}
