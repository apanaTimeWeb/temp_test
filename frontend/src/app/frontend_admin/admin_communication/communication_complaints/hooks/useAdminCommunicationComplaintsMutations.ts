// RESPONSIBILITY: Manage live complaint creation and status update mutations with !res.success guards.
// DATA FLOW: AdminCommunicationComplaintsPage -> useAdminCommunicationComplaintsMutations -> API -> backend controller.
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createAdminCommunicationComplaint,
  updateAdminCommunicationComplaintStatus,
} from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints_api';
import { ADMIN_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints.query_keys';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';

export function useAdminCommunicationComplaintsMutations() {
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
      subject: string;
      description: string;
      anonymous?: boolean;
      studentName?: string;
      priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    }) => {
      const intent = `create:${body.branchId}:${body.subject}`;
      const res = await createAdminCommunicationComplaint(body, getKey(intent));
      if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
        throw new Error((res as { message?: string }).message || 'Failed to create complaint');
      }
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (params: {
      id: string;
      body: {
        status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
        isEscalatedToHq?: boolean;
        resolvedNote?: string;
      };
    }) => {
      const intent = `status:${params.id}:${params.body.status}`;
      const res = await updateAdminCommunicationComplaintStatus(params.id, params.body, getKey(intent));
      if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
        throw new Error((res as { message?: string }).message || 'Failed to update complaint status');
      }
      clearKey(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  return {
    isMutating: createMutation.isPending || statusMutation.isPending,
    createComplaint: createMutation.mutateAsync,
    updateComplaintStatus: statusMutation.mutateAsync,
  };
}
