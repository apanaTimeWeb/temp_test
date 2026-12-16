// RESPONSIBILITY: Manage live notice creation, editing, broadcast dispatch, and deletion mutations with !res.success guards.
// DATA FLOW: AdminCommunicationNoticesPage -> useAdminCommunicationNoticesMutations -> API -> backend controller.
import {
  broadcastAdminCommunicationNotice,
  createAdminCommunicationNotice,
  deleteAdminCommunicationNotice,
  updateAdminCommunicationNotice,
} from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api';
import { ADMIN_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices.query_keys';
import type { NoticePriority } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

export function useAdminCommunicationNoticesMutations() {
  const queryClient = useQueryClient();
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => {
    if (!keysRef.current[intent]) keysRef.current[intent] = createIdempotencyKey();
    return keysRef.current[intent];
  }, []);

  const clearKey = useCallback((intent: string) => {
    delete keysRef.current[intent];
  }, []);

  const createMutation = useMutation({
    mutationFn: async (body: {
      branchId: string;
      title: string;
      message: string;
      validTill: string;
      priority?: NoticePriority;
      channels?: string[];
    }) => {
      const intent = `create:${body.branchId}:${body.title}`;
      const res = await createAdminCommunicationNotice(body, getKey(intent));
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      body: {
        branchId?: string;
        title?: string;
        message?: string;
        validTill?: string;
        priority?: NoticePriority;
        channels?: string[];
      };
    }) => {
      const intent = `update:${vars.id}:${vars.body.title ?? ''}`;
      const res = await updateAdminCommunicationNotice(vars.id, vars.body, getKey(intent));
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  const broadcastMutation = useMutation({
    mutationFn: async (id: string) => {
      const intent = `broadcast:${id}`;
      const res = await broadcastAdminCommunicationNotice(id, getKey(intent));
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const intent = `delete:${id}`;
      const res = await deleteAdminCommunicationNotice(id, getKey(intent));
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  return {
    isMutating:
      createMutation.isPending ||
      updateMutation.isPending ||
      broadcastMutation.isPending ||
      deleteMutation.isPending,
    createNotice: createMutation.mutateAsync,
    updateNotice: updateMutation.mutateAsync,
    broadcastNotice: broadcastMutation.mutateAsync,
    deleteNotice: deleteMutation.mutateAsync,
  };
}
