'use client';
// DATA FLOW: members_directory route/container -> this hook -> admin_members_directory_api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import {
  createAdminDirectoryMember,
  fetchAdminMembersDirectory,
  updateAdminDirectoryMember,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import {
  ADMIN_MEMBERS_DETAIL_NAVIGATION,
  ADMIN_MEMBERS_DIRECTORY_NAVIGATION,
  resolveAdminMembersDirectoryView,
} from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import type {
  AdminMembersCategory,
  AdminMembersCreateFormValues,
  AdminMembersDemoMutationResult,
  AdminMembersDepartment,
  AdminMembersDetailTab,
  AdminMembersDirectoryTab,
  AdminMembersMember,
  AdminMembersRenewal,
} from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';

const EMPTY_CATEGORIES: readonly AdminMembersCategory[] = [];
const EMPTY_DEPARTMENTS: readonly AdminMembersDepartment[] = [];
const EMPTY_RENEWALS: readonly AdminMembersRenewal[] = [];

export default function useAdminMembersDirectoryMain() {
  const t = useTranslations('ADMIN_MEMBERS');
  const queryClient = useQueryClient();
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

  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ signature: string; key: string } | null>(null);

  useEffect(() => {
    if (requestedTab) setLocalActiveTab(resolveAdminMembersDirectoryView(requestedTab));
  }, [requestedTab]);

  const scope = useMemo(
    () => ({ branchId: selectedBranchId ?? 'all' }),
    [selectedBranchId],
  );

  const membersQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminMembersDirectory(selectedBranchId),
    placeholderData: keepPreviousData,
  });

  const liveMembers: readonly AdminMembersMember[] = membersQuery.data ?? [];

  const createMutation = useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: Parameters<typeof createAdminDirectoryMember>[0];
      idempotencyKey: string;
    }) => createAdminDirectoryMember(payload, idempotencyKey),
    onSuccess: (_created, variables) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      setActiveTab('all');
      toast.success(t('DEMO_MEMBER_CREATED', { name: variables.payload.name }), {
        id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-104-5',
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('PERSISTENCE_BLOCKED'), {
        id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-89-4',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
      idempotencyKey,
    }: {
      id: string;
      payload: Parameters<typeof updateAdminDirectoryMember>[1];
      idempotencyKey: string;
    }) => updateAdminDirectoryMember(id, payload, idempotencyKey),
    onSuccess: (updated, variables) => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      if (updated) {
        setViewingMember((current) => (current?.id === variables.id ? updated : current));
      }
      setEditingMember(null);
      toast.success(t('MEMBER_UPDATE_DEMO_SUCCESS', { name: variables.payload.name ?? '' }), {
        id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-77-2',
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('MEMBER_EDIT_UNAVAILABLE'), {
        id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-77-2',
      });
    },
  });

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

  const handleAction = (_action: string, member: AdminMembersMember) => setEditingMember(member);

  const handleSaveDemoMember = (member: AdminMembersMember, values: AdminMembersCreateFormValues) => {
    const trimmedName = values.name.trim();
    const trimmedPhone = values.phone.trim();
    const sig = `${member.id}:${trimmedName}:${trimmedPhone}`;
    if (updateKeyRef.current?.signature !== sig) {
      updateKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    }
    updateMutation.mutate({
      id: member.id,
      payload: { name: trimmedName, phone: trimmedPhone },
      idempotencyKey: updateKeyRef.current.key,
    });
  };

  const handleAddMember = (values: AdminMembersCreateFormValues) => {
    const targetBranchId = selectedBranch?.id ?? (branches && branches.length > 0 ? branches[0]?.id : undefined);
    if (!targetBranchId) {
      toast.error('No active branch available for member enrollment.', {
        id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-89-4',
      });
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const nextMonthIso = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    const trimmedName = values.name.trim();
    const sig = `${targetBranchId}:${trimmedName}:${values.email.trim()}:${values.phone.trim()}`;
    if (createKeyRef.current?.signature !== sig) {
      createKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    }
    createMutation.mutate({
      payload: {
        branchId: targetBranchId,
        name: trimmedName,
        email: values.email.trim(),
        phone: values.phone.trim(),
        joinDate: todayIso,
        expiryDate: nextMonthIso,
        category: values.plan.trim() || undefined,
      },
      idempotencyKey: createKeyRef.current.key,
    });
  };

  const handleBulkAddMembers = (
    newMembers: Array<Omit<AdminMembersMember, 'id' | 'status' | 'feeStatus' | 'expiryDate'>>,
  ) => {
    const targetBranchId = selectedBranch?.id ?? (branches && branches.length > 0 ? branches[0]?.id : undefined);
    if (!targetBranchId) {
      toast.error('No active branch available for member import.', { id: 'admin_members-bulk-import-blocked' });
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const nextMonthIso = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    void Promise.allSettled(
      newMembers.map((m) =>
        createAdminDirectoryMember(
          {
            branchId: targetBranchId,
            name: m.name.trim(),
            email: m.email.trim(),
            phone: m.phone.trim(),
            joinDate: todayIso,
            expiryDate: nextMonthIso,
            category: m.plan.trim() || undefined,
          },
          createIdempotencyKey(),
        ),
      ),
    ).then((results) => {
      const succeededCount = results.filter((r) => r.status === 'fulfilled' && r.value !== null).length;
      const failedCount = results.filter((r) => r.status === 'rejected').length;
      if (succeededCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
        setActiveTab('all');
        toast.success(`Successfully imported ${succeededCount} students into directory.`, {
          id: 'admin-members-bulk-imported',
        });
      }
      if (failedCount > 0) toast.error(`${failedCount} student(s) failed to import.`, { id: 'admin_members-bulk-import-blocked' });
    });
  };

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
    editingMember,
    setEditingMember,
    handleSaveDemoMember,
    demoCategories: EMPTY_CATEGORIES,
    demoDepartments: EMPTY_DEPARTMENTS,
    demoRenewals: EMPTY_RENEWALS,
    createDemoCategory: (_name: string): AdminMembersDemoMutationResult => 'blocked',
    createDemoDepartment: (_name: string, _head: string): AdminMembersDemoMutationResult => 'blocked',
    recordDemoRenewalReminder: (_memberName: string) => false,
    handleAction,
    handleAddMember,
    handleBulkAddMembers,
    openMemberDetails: (member: AdminMembersMember) => {
      setViewingMember(member);
      setDetailTab('profile');
    },
  } as const;
}
