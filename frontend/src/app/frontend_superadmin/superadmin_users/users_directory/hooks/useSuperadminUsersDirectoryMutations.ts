// RESPONSIBILITY: TanStack Query v5 mutations for users directory with retry-safe Idempotency-Key (<=150 lines).
// FLOW: useSuperadminUsersDirectoryData -> useSuperadminUsersDirectoryMutations -> API -> backend controller.

import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createDirectoryUser, deleteDirectoryUser, dispatchDirectoryUserWhatsapp,
  updateDirectoryUser, updateDirectoryUserStatus,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import { SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.query_keys';
import {
  buildCreateDirectoryUserPayload, buildUpdateDirectoryUserPayload,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryMappers';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

const TOAST_PREFIX = 'superadmin:superadmin_users:users_directory';

export function useSuperadminUsersDirectoryMutations({ showToast }: { showToast: (msg: string) => void }) {
  const queryClient = useQueryClient();
  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((slot: string) => (keysRef.current[slot] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((slot: string) => { delete keysRef.current[slot]; }, []);
  const invalidateAll = useCallback(
    () => queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.all }),
    [queryClient],
  );

  const createMutation = useMutation({
    mutationFn: ({ formData, intentKey }: { formData: SuperadminUsersFormValues; intentKey: string }) =>
      createDirectoryUser(buildCreateDirectoryUserPayload(formData), getKey(intentKey)),
    onSuccess: async (_d, { formData, intentKey }) => {
      clearKey(intentKey);
      showToast(`User invitation created and sent to ${formData.email}!`);
      await invalidateAll();
    },
    onError: () => toast.error('Failed to create user', { id: `${TOAST_PREFIX}:create_error` }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData, intentKey }: { id: string; formData: SuperadminUsersFormValues; intentKey: string }) =>
      updateDirectoryUser(id, buildUpdateDirectoryUserPayload(formData), getKey(intentKey)),
    onSuccess: async (_d, { formData, intentKey }) => {
      clearKey(intentKey);
      showToast(`User ${formData.name} updated successfully!`);
      await invalidateAll();
    },
    onError: () => toast.error('Failed to update user', { id: `${TOAST_PREFIX}:update_error` }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus, intentKey }: { id: string; nextStatus: 'Active' | 'Suspended'; intentKey: string }) =>
      updateDirectoryUserStatus(id, nextStatus, getKey(intentKey)),
    onSuccess: async (_d, { nextStatus, intentKey }) => {
      clearKey(intentKey);
      showToast(`Account status updated to ${nextStatus}.`);
      await invalidateAll();
    },
    onError: () => toast.error('Failed to update account status', { id: `${TOAST_PREFIX}:status_error` }),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, intentKey }: { id: string; intentKey: string }) => deleteDirectoryUser(id, getKey(intentKey)),
    onSuccess: async (_d, { intentKey }) => {
      clearKey(intentKey);
      showToast('User account deleted cleanly.');
      await invalidateAll();
    },
    onError: () => toast.error('Failed to delete user', { id: `${TOAST_PREFIX}:delete_error` }),
  });

  const whatsappMutation = useMutation({
    mutationFn: async (payload: { userIds: string[]; message: string }) => {
      const intentKey = `whatsapp:${payload.userIds.join(',')}`;
      return { res: await dispatchDirectoryUserWhatsapp(payload, getKey(intentKey)), intentKey };
    },
    onSuccess: ({ res, intentKey }) => {
      clearKey(intentKey);
      showToast(`Logged WhatsApp broadcast audit: ${res.dispatchedCount} eligible (${res.skippedCount} skipped)`);
    },
    onError: () => toast.error('Failed to record WhatsApp dispatch', { id: `${TOAST_PREFIX}:whatsapp_error` }),
  });

  const saveUser = useCallback(
    (formData: SuperadminUsersFormValues, editUser: SuperadminUserData | null, onDone: () => void) => {
      if (editUser) {
        updateMutation.mutate({ id: editUser.id, formData, intentKey: `update:${editUser.id}` }, { onSuccess: onDone });
        return;
      }
      createMutation.mutate({ formData, intentKey: `create:${formData.email}` }, { onSuccess: onDone });
    },
    [createMutation, updateMutation],
  );

  const toggleUserStatus = useCallback(
    (id: string, current: SuperadminUsersStatus) => {
      const nextStatus: 'Active' | 'Suspended' = current === 'Active' ? 'Suspended' : 'Active';
      statusMutation.mutate({ id, nextStatus, intentKey: `status:${id}:${nextStatus}` });
    },
    [statusMutation],
  );

  const deleteUser = useCallback(
    async (id: string) => { await deleteMutation.mutateAsync({ id, intentKey: `delete:${id}` }); },
    [deleteMutation],
  );

  return {
    saveUser, toggleUserStatus, deleteUser,
    recordWhatsappDispatch: whatsappMutation.mutateAsync,
    isRecordingWhatsapp: whatsappMutation.isPending,
  };
}
