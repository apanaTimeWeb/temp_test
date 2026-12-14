// hooks/useSuperadminUsageQuotaRequestsMutations.ts
// RESPONSIBILITY: TanStack Query v5 mutation hooks for 1-click approving and rejecting quota requests.
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';
import {
  approveQuotaRequestApi,
  rejectQuotaRequestApi,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.api';
import type {
  ApproveQuotaRequestFormValues,
  RejectQuotaRequestFormValues,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';

export function useSuperadminUsageQuotaRequestsMutations() {
  const queryClient = useQueryClient();
  const idempotencyRef = useRef<{ action: string; key: string } | null>(null);

  const getIdempotencyKey = (action: string) => {
    if (idempotencyRef.current?.action === action) {
      return idempotencyRef.current.key;
    }
    const key = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${action}-${Date.now()}`;
    idempotencyRef.current = { action, key };
    return key;
  };

  const approveMutation = useMutation({
    mutationFn: async (payload: ApproveQuotaRequestFormValues) => {
      const key = getIdempotencyKey(`approve-${payload.requestId}`);
      const res = await approveQuotaRequestApi(payload, key);
      if (res.success && res.data) {
        idempotencyRef.current = null;
        return res.data;
      }
      throw new Error((!res.success ? res.message : undefined) || 'Failed to approve quota request');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.all,
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (payload: RejectQuotaRequestFormValues) => {
      const key = getIdempotencyKey(`reject-${payload.requestId}`);
      const res = await rejectQuotaRequestApi(payload, key);
      if (res.success && res.data) {
        idempotencyRef.current = null;
        return res.data;
      }
      throw new Error((!res.success ? res.message : undefined) || 'Failed to reject quota request');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.all,
      });
    },
  });

  return {
    approveRequest: approveMutation.mutateAsync,
    isApproving: approveMutation.isPending,
    rejectRequest: rejectMutation.mutateAsync,
    isRejecting: rejectMutation.isPending,
  };
}
