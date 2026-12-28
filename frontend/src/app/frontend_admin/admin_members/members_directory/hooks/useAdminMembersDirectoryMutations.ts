'use client';
// DATA FLOW: members_directory UI actions -> useAdminMembersDirectoryMutations -> admin_members_directory_api -> backend.

import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import { createAdminDirectoryMember, deleteAdminDirectoryMember, updateAdminDirectoryMember } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import type { AdminMembersCreateFormValues, AdminMembersDirectoryTab, AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import {
  getEnrollmentDateWindow,
  resolveMemberBranchId,
  resolveMemberOptionIds,
  type MemberFormOptionsArg,
  type MemberPrefillParams,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryFormHelpers';
import { resolveAdminMembersDirectoryErrorMessage } from '@/app/frontend_admin/admin_members/members_directory/utils/resolveAdminMembersDirectoryErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

interface UseAdminMembersDirectoryMutationsArgs {
  selectedBranch: { id: string; name: string } | null | undefined;
  branches: ReadonlyArray<{ id: string; name: string }>;
  memberOptions?: MemberFormOptionsArg;
  prefillMember?: MemberPrefillParams;
  setActiveTab: (tab: AdminMembersDirectoryTab) => void;
  setViewingMember: (updater: AdminMembersMember | null | ((cur: AdminMembersMember | null) => AdminMembersMember | null)) => void;
  setEditingMember: (member: AdminMembersMember | null) => void;
}

export function useAdminMembersDirectoryMutations({
  selectedBranch, branches, memberOptions, prefillMember, setActiveTab, setViewingMember, setEditingMember,
}: UseAdminMembersDirectoryMutationsArgs) {
  const t = useTranslations('ADMIN_MEMBERS');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);
  const resolveError = (err: unknown, fallbackKey: string) => resolveAdminMembersDirectoryErrorMessage(err, (k) => t(k), fallbackKey);
  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: Parameters<typeof createAdminDirectoryMember>[0]; idempotencyKey: string }) => createAdminDirectoryMember(payload, idempotencyKey),
    onSuccess: (_created, variables) => {
      createKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all }); setActiveTab('all');
      toast.success(t('DEMO_MEMBER_CREATED', { name: variables.payload.name }), { id: 'admin-members-directory-create-success' });
    },
    onError: (err) => toast.error(resolveError(err, 'CREATE_MEMBER_FAILED'), { id: 'admin-members-directory-create-error' }),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload, idempotencyKey }: { id: string; payload: Parameters<typeof updateAdminDirectoryMember>[1]; idempotencyKey: string }) => updateAdminDirectoryMember(id, payload, idempotencyKey),
    onSuccess: (updated, variables) => {
      updateKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      if (updated) setViewingMember((current) => (current?.id === variables.id ? updated : current));
      setEditingMember(null); toast.success(t('MEMBER_UPDATE_DEMO_SUCCESS', { name: variables.payload.name ?? '' }), { id: 'admin-members-directory-update-success' });
    },
    onError: (err) => toast.error(resolveError(err, 'MEMBER_EDIT_UNAVAILABLE'), { id: 'admin-members-directory-update-error' }),
  });
  const deleteMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => deleteAdminDirectoryMember(id, idempotencyKey),
    onSuccess: () => {
      deleteKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all }); setViewingMember(null);
      toast.success(t('MEMBER_DELETE_SUCCESS'), { id: 'admin-members-directory-deleted' });
    },
    onError: (err) => toast.error(resolveError(err, 'MEMBER_DELETE_FAILED'), { id: 'admin-members-directory-delete-error' }),
  });

  const handleSaveDemoMember = (member: AdminMembersMember, values: AdminMembersCreateFormValues) => {
    const ids = resolveMemberOptionIds(values, memberOptions);
    const norm = (val?: string | null) => (val ?? '').trim().toLowerCase();
    const prevSeat = norm(member.seat); const nextSeat = norm(values.seat);
    const prevLocker = norm(member.locker); const nextLocker = norm(values.locker);
    const seatPatch = values.seat !== undefined && nextSeat === '' && (prevSeat || member.seatId) ? { seatId: null } : nextSeat !== '' && nextSeat !== prevSeat && ids.seatId ? { seatId: ids.seatId } : {};
    const lockerPatch = values.locker !== undefined && nextLocker === '' && (prevLocker || member.lockerId) ? { lockerId: null } : nextLocker !== '' && nextLocker !== prevLocker && ids.lockerId ? { lockerId: ids.lockerId } : {};
    const trimmedCategory = values.category?.trim(); const trimmedDepartment = values.department?.trim();
    const payload = {
      name: values.name.trim(), phone: values.phone.trim(),
      ...(trimmedCategory ? { category: trimmedCategory.slice(0, 64) } : values.category === '' ? { category: '' } : {}),
      ...(trimmedDepartment ? { department: trimmedDepartment.slice(0, 80) } : values.department === '' ? { department: '' } : {}),
      ...(ids.planId ? { planId: ids.planId } : {}), ...(ids.shiftId ? { shiftId: ids.shiftId } : {}),
      ...seatPatch, ...lockerPatch,
    };
    const sig = JSON.stringify({ op: 'UPDATE', id: member.id, payload });
    if (updateKeyRef.current?.signature !== sig) updateKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    updateMutation.mutate({ id: member.id, payload, idempotencyKey: updateKeyRef.current.key });
  };

  const handleAddMember = (values: AdminMembersCreateFormValues) => {
    const targetBranchId = resolveMemberBranchId(values.branch || prefillMember?.branchId, branches, selectedBranch);
    if (!targetBranchId) { toast.error(t('NO_ACTIVE_BRANCH_ENROLL'), { id: 'admin-members-directory-no-branch' }); return; }
    const ids = resolveMemberOptionIds(values, memberOptions);
    const { joinDate, expiryDate } = getEnrollmentDateWindow(ids.planDurationDays);
    const resolvedCategory = (values.category?.trim() || values.plan.trim()).slice(0, 64) || undefined;
    const resolvedDepartment = values.department?.trim().slice(0, 80) || undefined;
    const payload = {
      branchId: targetBranchId, name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(),
      joinDate, expiryDate, category: resolvedCategory,
      ...(resolvedDepartment ? { department: resolvedDepartment } : {}),
      ...(ids.planId ? { planId: ids.planId } : {}), ...(ids.shiftId ? { shiftId: ids.shiftId } : {}),
      ...(ids.seatId ? { seatId: ids.seatId } : {}), ...(ids.lockerId ? { lockerId: ids.lockerId } : {}),
      ...(prefillMember?.enquiryId ? { enquiryId: prefillMember.enquiryId } : {}),
    };
    const sig = JSON.stringify({ op: 'CREATE', payload });
    if (createKeyRef.current?.signature !== sig) createKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    createMutation.mutate({ payload, idempotencyKey: createKeyRef.current.key });
  };

  const handleBulkAddMembers = (newMembers: Array<Omit<AdminMembersMember, 'id' | 'status' | 'feeStatus' | 'expiryDate'>>) => {
    const fallbackBranchId = selectedBranch?.id ?? branches[0]?.id;
    if (!fallbackBranchId) { toast.error(t('NO_ACTIVE_BRANCH_IMPORT'), { id: 'admin_members-bulk-import-blocked' }); return; }
    void (async () => {
      const results: Array<PromiseSettledResult<AdminMembersMember | null>> = [];
      for (let i = 0; i < newMembers.length; i += 5) {
        const batchResults = await Promise.allSettled(newMembers.slice(i, i + 5).map((m) => {
          const ids = resolveMemberOptionIds(m, memberOptions);
          const { joinDate, expiryDate } = getEnrollmentDateWindow(ids.planDurationDays);
          return createAdminDirectoryMember({
            branchId: resolveMemberBranchId(m.branch, branches, selectedBranch) ?? fallbackBranchId,
            name: m.name.trim(), email: m.email.trim(), phone: m.phone.trim(), joinDate, expiryDate,
            ...(m.category?.trim() ? { category: m.category.trim().slice(0, 64) } : {}),
            ...(ids.planId ? { planId: ids.planId } : {}), ...(ids.shiftId ? { shiftId: ids.shiftId } : {}),
            ...(ids.seatId ? { seatId: ids.seatId } : {}),
          }, createIdempotencyKey());
        }));
        results.push(...batchResults);
      }
      const succeededCount = results.filter((r) => r.status === 'fulfilled' && r.value !== null).length;
      const failedCount = results.filter((r) => r.status === 'rejected').length;
      if (succeededCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
        setActiveTab('all');
        toast.success(t('BULK_IMPORT_SUCCESS', { count: succeededCount }), { id: 'admin-members-bulk-imported' });
      }
      if (failedCount > 0) {
        const quotaErr = results.find((r): r is PromiseRejectedResult => r.status === 'rejected' && typeof r.reason === 'object' && r.reason !== null && 'errorCode' in r.reason && String((r.reason as { errorCode: unknown }).errorCode).toUpperCase().startsWith('QUOTA.'));
        toast.error(quotaErr ? resolveError(quotaErr.reason, 'BULK_IMPORT_FAILED_COUNT') : t('BULK_IMPORT_FAILED_COUNT', { count: failedCount }), { id: 'admin_members-bulk-import-blocked' });
      }
    })();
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
