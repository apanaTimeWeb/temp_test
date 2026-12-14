// RESPONSIBILITY: Manage live notice creation and deletion mutations with !res.success guards.
// DATA FLOW: AdminCommunicationNoticesPage -> useAdminCommunicationNoticesMutations -> API -> backend controller.
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createAdminCommunicationNotice,
  deleteAdminCommunicationNotice,
} from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api';
import { ADMIN_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices.query_keys';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';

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
      priority?: 'STANDARD' | 'IMPORTANT' | 'URGENT';
      channels?: string[];
    }) => {
      const intent = `create:${body.branchId}:${body.title}`;
      const res = await createAdminCommunicationNotice(body, getKey(intent));
      if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
        throw new Error((res as { message?: string }).message || 'Failed to create notice');
      }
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
      if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
        throw new Error((res as { message?: string }).message || 'Failed to delete notice');
      }
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  return {
    isMutating: createMutation.isPending || deleteMutation.isPending,
    createNotice: createMutation.mutateAsync,
    deleteNotice: deleteMutation.mutateAsync,
  };
}
