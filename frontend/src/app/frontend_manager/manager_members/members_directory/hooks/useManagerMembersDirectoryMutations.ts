import {
  graduateManagerMember,
  updateManagerMemberProfile,
  updateManagerMemberStatus,
} from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import type {
  ManagerMembersDirectoryBackendStatus,
  ManagerMembersDirectoryGraduatePayload,
  ManagerMembersDirectoryRecord,
  ManagerMembersDirectoryStatusOptions,
  ManagerMembersDirectoryTenantScope,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: UI mutation intent -> useRef Idempotency-Key -> PATCH API -> invalidateQueries cache reconciliation. */
export function useManagerMembersDirectoryMutations(tenantScope: ManagerMembersDirectoryTenantScope) {
  const tErrors = useTranslations('manager.manager_member_directory.errors');
  const queryClient = useQueryClient();
  const profileKeyRef = useRef<string | null>(null);
  const statusKeyRef = useRef<string | null>(null);
  const graduateKeyRef = useRef<string | null>(null);

  const profileMutation = useMutation({
    mutationFn: async (updatedMember: ManagerMembersDirectoryRecord) => {
      const key = profileKeyRef.current ?? createIdempotencyKey();
      profileKeyRef.current = key;
      const res = await updateManagerMemberProfile(
        updatedMember.id,
        {
          name: updatedMember.name,
          phone: updatedMember.phone,
          email: updatedMember.email,
          address: updatedMember.address,
          dob: updatedMember.dob,
          gender: updatedMember.gender,
          department: updatedMember.department,
          college: updatedMember.college,
          preparationFor: updatedMember.preparationFor,
          guardian: updatedMember.guardian,
          emergencyContact: updatedMember.emergencyContact,
          remarks: updatedMember.remarks,
          type: updatedMember.type,
          expiryDate: updatedMember.expiryDate,
          shift: updatedMember.shift,
          seat: updatedMember.seat,
          locker: updatedMember.locker,
        },
        key,
      );
      if (!res.success) throw new Error(res.message || tErrors('UPDATE_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      profileKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.lists(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('UPDATE_FAILED'), {
        id: 'members-directory-update-error',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      options,
    }: {
      id: string;
      status: ManagerMembersDirectoryBackendStatus;
      options?: ManagerMembersDirectoryStatusOptions;
    }) => {
      const key = statusKeyRef.current ?? createIdempotencyKey();
      statusKeyRef.current = key;
      const res = await updateManagerMemberStatus(id, status, key, options);
      if (!res.success) throw new Error(res.message || tErrors('UPDATE_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.lists(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('UPDATE_FAILED'), {
        id: 'members-directory-status-error',
      });
    },
  });

  const graduateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ManagerMembersDirectoryGraduatePayload }) => {
      const key = graduateKeyRef.current ?? createIdempotencyKey();
      graduateKeyRef.current = key;
      const res = await graduateManagerMember(id, payload, key);
      if (!res.success) throw new Error(res.message || tErrors('UPDATE_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      graduateKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.lists(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('UPDATE_FAILED'), {
        id: 'members-directory-graduate-error',
      });
    },
  });

  const updateMember = useCallback(async (updatedMember: ManagerMembersDirectoryRecord) => {
    if (!updatedMember.id) return;
    profileKeyRef.current = createIdempotencyKey();
    await profileMutation.mutateAsync(updatedMember);
  }, [profileMutation]);

  const updateMemberStatus = useCallback(
    async (id: string, status: ManagerMembersDirectoryBackendStatus, options?: ManagerMembersDirectoryStatusOptions) => {
      statusKeyRef.current = createIdempotencyKey();
      await statusMutation.mutateAsync({ id, status, options });
    },
    [statusMutation],
  );

  const graduateMember = useCallback(
    async (id: string, payload: ManagerMembersDirectoryGraduatePayload) => {
      graduateKeyRef.current = createIdempotencyKey();
      await graduateMutation.mutateAsync({ id, payload });
    },
    [graduateMutation],
  );

  return {
    updateMember,
    updateMemberStatus,
    graduateMember,
    isMutating: profileMutation.isPending || statusMutation.isPending || graduateMutation.isPending,
  };
}
