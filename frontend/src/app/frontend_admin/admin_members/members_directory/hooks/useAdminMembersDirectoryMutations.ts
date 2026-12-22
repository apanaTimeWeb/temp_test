'use client';
// DATA FLOW: members_directory UI actions -> useAdminMembersDirectoryMutations -> admin_members_directory_api -> backend.

import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import { createAdminDirectoryMember, deleteAdminDirectoryMember, updateAdminDirectoryMember } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import type { AdminMembersCreateFormValues, AdminMembersDirectoryTab, AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { resolveAdminMembersDirectoryErrorMessage } from '@/app/frontend_admin/admin_members/members_directory/utils/resolveAdminMembersDirectoryErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

interface UseAdminMembersDirectoryMutationsArgs {
  selectedBranch: { id: string; name: string } | null | undefined;
  branches: ReadonlyArray<{ id: string; name: string }>;
  setActiveTab: (tab: AdminMembersDirectoryTab) => void;
  setViewingMember: (updater: AdminMembersMember | null | ((cur: AdminMembersMember | null) => AdminMembersMember | null)) => void;
  setEditingMember: (member: AdminMembersMember | null) => void;
}

function toLocalCalendarIsoDate(offsetDays = 0): string {
  const date = new Date();
  if (offsetDays) date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getEnrollmentDateWindow() {
  return { joinDate: toLocalCalendarIsoDate(0), expiryDate: toLocalCalendarIsoDate(30) };
}

export function useAdminMembersDirectoryMutations({
  selectedBranch,
  branches,
  setActiveTab,
  setViewingMember,
  setEditingMember,
}: UseAdminMembersDirectoryMutationsArgs) {
  const t = useTranslations('ADMIN_MEMBERS');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);
  const resolveError = (err: unknown, fallbackKey: string) =>
    resolveAdminMembersDirectoryErrorMessage(err, (k) => t(k), fallbackKey);

  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: Parameters<typeof createAdminDirectoryMember>[0]; idempotencyKey: string }) =>
      createAdminDirectoryMember(payload, idempotencyKey),
    onSuccess: (_created, variables) => {
      createKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      setActiveTab('all');
      toast.success(t('DEMO_MEMBER_CREATED', { name: variables.payload.name }), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-104-5' });
    },
    onError: (err) => toast.error(resolveError(err, 'CREATE_MEMBER_FAILED'), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-89-4' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload, idempotencyKey }: { id: string; payload: Parameters<typeof updateAdminDirectoryMember>[1]; idempotencyKey: string }) =>
      updateAdminDirectoryMember(id, payload, idempotencyKey),
    onSuccess: (updated, variables) => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      if (updated) setViewingMember((current) => (current?.id === variables.id ? updated : current));
      setEditingMember(null);
      toast.success(t('MEMBER_UPDATE_DEMO_SUCCESS', { name: variables.payload.name ?? '' }), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-77-2' });
    },
    onError: (err) => toast.error(resolveError(err, 'MEMBER_EDIT_UNAVAILABLE'), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-77-2' }),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => deleteAdminDirectoryMember(id, idempotencyKey),
    onSuccess: () => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      setViewingMember(null);
      toast.success(t('MEMBER_DELETE_SUCCESS'), { id: 'admin-members-directory-deleted' });
    },
    onError: (err) => toast.error(resolveError(err, 'MEMBER_DELETE_FAILED'), { id: 'admin-members-directory-delete-error' }),
  });

  const resolveBranchId = (branchLabel?: string) => {
    const trimmed = branchLabel?.trim().toLowerCase();
    if (trimmed) {
      const matched = branches.find((b) => b.id.toLowerCase() === trimmed || b.name.toLowerCase() === trimmed);
      if (matched) return matched.id;
    }
    return selectedBranch?.id ?? branches[0]?.id;
  };

  const handleSaveDemoMember = (member: AdminMembersMember, values: AdminMembersCreateFormValues) => {
    const trimmedName = values.name.trim();
    const trimmedPhone = values.phone.trim();
    const trimmedPlan = values.plan.trim();
    const payload = { name: trimmedName, phone: trimmedPhone, ...(trimmedPlan ? { category: trimmedPlan.slice(0, 64) } : {}) };
    const sig = JSON.stringify({ op: 'UPDATE', id: member.id, payload });
    if (updateKeyRef.current?.signature !== sig) updateKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    updateMutation.mutate({
      id: member.id,
      payload,
      idempotencyKey: updateKeyRef.current.key,
    });
  };

  const handleAddMember = (values: AdminMembersCreateFormValues) => {
    const targetBranchId = resolveBranchId(values.branch);
    if (!targetBranchId) { toast.error(t('NO_ACTIVE_BRANCH_ENROLL'), { id: 'admin_members-members_directory-hooks-useAdminMembersDirectoryMain-toast-89-4' }); return; }
    const { joinDate, expiryDate } = getEnrollmentDateWindow();
    const trimmedName = values.name.trim();
    const payload = { branchId: targetBranchId, name: trimmedName, email: values.email.trim(), phone: values.phone.trim(), joinDate, expiryDate, category: values.plan.trim().slice(0, 64) || undefined };
    const sig = JSON.stringify({ op: 'CREATE', payload });
    if (createKeyRef.current?.signature !== sig) createKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    createMutation.mutate({
      payload,
      idempotencyKey: createKeyRef.current.key,
    });
  };

  const handleBulkAddMembers = (newMembers: Array<Omit<AdminMembersMember, 'id' | 'status' | 'feeStatus' | 'expiryDate'>>) => {
    const fallbackBranchId = selectedBranch?.id ?? branches[0]?.id;
    if (!fallbackBranchId) { toast.error(t('NO_ACTIVE_BRANCH_IMPORT'), { id: 'admin_members-bulk-import-blocked' }); return; }
    const { joinDate, expiryDate } = getEnrollmentDateWindow();
    void Promise.allSettled(newMembers.map((m) => createAdminDirectoryMember(
      { branchId: resolveBranchId(m.branch) ?? fallbackBranchId, name: m.name.trim(), email: m.email.trim(), phone: m.phone.trim(), joinDate, expiryDate, category: m.plan.trim().slice(0, 64) || undefined },
      createIdempotencyKey(),
    ))).then((results) => {
      const succeededCount = results.filter((r) => r.status === 'fulfilled' && r.value !== null).length;
      const failedCount = results.filter((r) => r.status === 'rejected').length;
      if (succeededCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
        setActiveTab('all');
        toast.success(t('BULK_IMPORT_SUCCESS', { count: succeededCount }), { id: 'admin-members-bulk-imported' });
      }
      if (failedCount > 0) {
        const firstQuotaError = results.find(
          (r): r is PromiseRejectedResult =>
            r.status === 'rejected' &&
            typeof r.reason === 'object' &&
            r.reason !== null &&
            'errorCode' in r.reason &&
            typeof (r.reason as { errorCode?: unknown }).errorCode === 'string' &&
            String((r.reason as { errorCode: string }).errorCode).toUpperCase().startsWith('QUOTA.'),
        );
        const message = firstQuotaError
          ? resolveError(firstQuotaError.reason, 'BULK_IMPORT_FAILED_COUNT')
          : t('BULK_IMPORT_FAILED_COUNT', { count: failedCount });
        toast.error(message, { id: 'admin_members-bulk-import-blocked' });
      }
    });
  };

  const handleDeleteMember = (id: string) => {
    if (deleteKeyRef.current?.id !== id) deleteKeyRef.current = { id, key: createIdempotencyKey() };
    return deleteMutation.mutateAsync({ id, idempotencyKey: deleteKeyRef.current.key });
  };

  return {
    handleSaveDemoMember, handleAddMember, handleBulkAddMembers, handleDeleteMember,
    isCreating: createMutation.isPending, isUpdating: updateMutation.isPending, isDeleting: deleteMutation.isPending,
  };
}
