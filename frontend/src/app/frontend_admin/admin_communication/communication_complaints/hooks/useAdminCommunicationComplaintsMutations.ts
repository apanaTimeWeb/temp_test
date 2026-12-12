// RESPONSIBILITY: Manage live complaint creation and status update mutations with !res.success guards.
// DATA FLOW: AdminCommunicationComplaintsPage -> useAdminCommunicationComplaintsMutations -> API -> backend controller.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createAdminCommunicationComplaint,
  updateAdminCommunicationComplaintStatus,
} from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints_api';
import { ADMIN_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints.query_keys';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';

export function useAdminCommunicationComplaintsMutations() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (body: {
      branchId: string;
      subject: string;
      description: string;
      anonymous?: boolean;
    }) => {
      const res = await createAdminCommunicationComplaint(body, createIdempotencyKey());
      if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
        throw new Error((res as { message?: string }).message || 'Failed to create complaint');
      }
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (params: {
      id: string;
      body: {
        status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
        resolvedNote?: string;
      };
    }) => {
      const res = await updateAdminCommunicationComplaintStatus(params.id, params.body, createIdempotencyKey());
      if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
        throw new Error((res as { message?: string }).message || 'Failed to update complaint status');
      }
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });
    },
  });

  return {
    createComplaint: createMutation.mutateAsync,
    updateComplaintStatus: statusMutation.mutateAsync,
  };
}
