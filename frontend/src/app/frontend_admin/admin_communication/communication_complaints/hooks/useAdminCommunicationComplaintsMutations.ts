// RESPONSIBILITY: Manage live complaint creation and status update mutations with !res.success & pending guards.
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
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.all });

  const createMutation = useMutation({
    mutationFn: async (body: {
      branchId: string;
      subject: string;
      description: string;
      anonymous?: boolean;
      studentName?: string;
      studentPhone?: string;
      category?: string;
      seatNumber?: string;
      priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    }) => {
      const intent = `create:${JSON.stringify(body)}`;
      const res = await createAdminCommunicationComplaint(body, getKey(intent));
      clearKey(intent);
      return res;
    },
    onSuccess: invalidateAll,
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
      const intent = `status:${JSON.stringify(params)}`;
      const res = await updateAdminCommunicationComplaintStatus(params.id, params.body, getKey(intent));
      clearKey(intent);
      return res;
    },
    onSuccess: invalidateAll,
  });

  return {
    isMutating: createMutation.isPending || statusMutation.isPending,
    createComplaint: (body: Parameters<typeof createMutation.mutateAsync>[0]) =>
      createMutation.isPending ? Promise.resolve(undefined) : createMutation.mutateAsync(body),
    updateComplaintStatus: (params: Parameters<typeof statusMutation.mutateAsync>[0]) =>
      statusMutation.isPending ? Promise.resolve(undefined) : statusMutation.mutateAsync(params),
  };
}
