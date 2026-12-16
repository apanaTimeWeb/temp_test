// RESPONSIBILITY: TanStack Query v5 mutation hooks for users directory (create, update, status, WhatsApp dispatch audit).
// FLOW: useSuperadminUsersDirectoryData -> useSuperadminUsersDirectoryMutations -> API -> backend controller.

import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createDirectoryUser,
  deleteDirectoryUser,
  dispatchDirectoryUserWhatsapp,
  updateDirectoryUser,
  updateDirectoryUserStatus,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import { SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.query_keys';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

interface UseDirectoryMutationsParams {
  showToast: (msg: string) => void;
}

export function useSuperadminUsersDirectoryMutations({ showToast }: UseDirectoryMutationsParams) {
  const queryClient = useQueryClient();
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intentKey: string) => {
    if (!idempotencyKeysRef.current[intentKey]) {
      idempotencyKeysRef.current[intentKey] = createIdempotencyKey();
    }
    return idempotencyKeysRef.current[intentKey];
  }, []);

  const clearKey = useCallback((intentKey: string) => {
    delete idempotencyKeysRef.current[intentKey];
  }, []);

  const createMutation = useMutation({
    mutationFn: async ({
      formData,
      intentKey,
    }: {
      formData: SuperadminUsersFormValues;
      intentKey: string;
    }) => {
      const username = formData.username || formData.email.split('@')[0];
      const branch = formData.branch || 'Headquarters Central';
      return createDirectoryUser(
        {
          name: formData.name,
          username,
          email: formData.email,
          role: formData.role,
          ...(formData.libraryId ? { libraryId: formData.libraryId } : {}),
          branch,
          twoFactor: Boolean(formData.twoFactor ?? false),
          ...(formData.password ? { password: formData.password } : {}),
        },
        getKey(intentKey),
      );
    },
    onSuccess: async (_data, { formData, intentKey }) => {
      clearKey(intentKey);
      showToast(`User invitation created and sent to ${formData.email}!`);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.lists() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create user', {
        id: 'superadmin:superadmin_users:users_directory:create_error',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      formData,
      intentKey,
    }: {
      id: string;
      formData: SuperadminUsersFormValues;
      intentKey: string;
    }) =>
      updateDirectoryUser(
        id,
        {
          name: formData.name,
          username: formData.username,
          email: formData.email,
          role: formData.role,
          branch: formData.branch,
          twoFactor: Boolean(formData.twoFactor ?? false),
        },
        getKey(intentKey),
      ),
    onSuccess: async (_data, { formData, intentKey }) => {
      clearKey(intentKey);
      showToast(`User ${formData.name} updated successfully!`);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.lists() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update user', {
        id: 'superadmin:superadmin_users:users_directory:update_error',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      nextStatus,
      intentKey,
    }: {
      id: string;
      nextStatus: 'Active' | 'Suspended';
      intentKey: string;
    }) => updateDirectoryUserStatus(id, nextStatus, getKey(intentKey)),
    onSuccess: async (_data, { nextStatus, intentKey }) => {
      clearKey(intentKey);
      showToast(`Account status updated to ${nextStatus}.`);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.lists() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update account status', {
        id: 'superadmin:superadmin_users:users_directory:status_error',
      });
    },
  });

  const whatsappMutation = useMutation({
    mutationFn: async (payload: { userIds: string[]; message: string }) => {
      const intentKey = `whatsapp:${payload.userIds.join(',')}`;
      const res = await dispatchDirectoryUserWhatsapp(payload, getKey(intentKey));
      return { res, intentKey };
    },
    onSuccess: ({ res, intentKey }) => {
      clearKey(intentKey);
      showToast(
        `Logged WhatsApp broadcast audit: ${res.dispatchedCount} eligible (${res.skippedCount} skipped)`,
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to record WhatsApp dispatch', {
        id: 'superadmin:superadmin_users:users_directory:whatsapp_error',
      });
    },
  });

  const saveUser = useCallback(
    (formData: SuperadminUsersFormValues, editUser: SuperadminUserData | null, onDone: () => void) => {
      if (editUser) {
        const intentKey = `update:${editUser.id}`;
        updateMutation.mutate({ id: editUser.id, formData, intentKey }, { onSuccess: () => onDone() });
        return;
      }
      const intentKey = `create:${formData.email}`;
      createMutation.mutate({ formData, intentKey }, { onSuccess: () => onDone() });
    },
    [createMutation, updateMutation],
  );

  const deleteMutation = useMutation({
    mutationFn: async ({ id, intentKey }: { id: string; intentKey: string }) =>
      deleteDirectoryUser(id, getKey(intentKey)),
    onSuccess: async (_data, { intentKey }) => {
      clearKey(intentKey);
      showToast('User account deleted cleanly.');
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.lists() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to delete user', {
        id: 'superadmin:superadmin_users:users_directory:delete_error',
      });
    },
  });

  const toggleUserStatus = useCallback(
    (id: string, current: SuperadminUsersStatus) => {
      const nextStatus: 'Active' | 'Suspended' = current === 'Active' ? 'Suspended' : 'Active';
      const intentKey = `status:${id}:${nextStatus}`;
      statusMutation.mutate({ id, nextStatus, intentKey });
    },
    [statusMutation],
  );

  const deleteUser = useCallback(
    async (id: string) => {
      const intentKey = `delete:${id}`;
      await deleteMutation.mutateAsync({ id, intentKey });
    },
    [deleteMutation],
  );

  return {
    saveUser,
    toggleUserStatus,
    deleteUser,
    recordWhatsappDispatch: whatsappMutation.mutateAsync,
    isRecordingWhatsapp: whatsappMutation.isPending,
  };
}
