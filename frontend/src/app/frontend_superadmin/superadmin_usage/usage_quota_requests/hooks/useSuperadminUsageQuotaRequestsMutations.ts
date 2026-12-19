// hooks/useSuperadminUsageQuotaRequestsMutations.ts
// RESPONSIBILITY: TanStack Query v5 mutation hooks for approving/rejecting quota requests with payload-scoped idempotency.
import { useMemo, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';
import {
  approveQuotaRequestApi,
  rejectQuotaRequestApi,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.api';
import { readQuotaRequestsScope } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/utils/SuperadminUsageQuotaRequestsScope';
import type {
  ApproveQuotaRequestFormValues,
  RejectQuotaRequestFormValues,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';

export function useSuperadminUsageQuotaRequestsMutations() {
  const queryClient = useQueryClient();
  const scope = useMemo(() => readQuotaRequestsScope(), []);
  const idempotencyRef = useRef<Map<string, string>>(new Map());

  const getIdempotencyKey = (intent: string) => {
    const existing = idempotencyRef.current.get(intent);
    if (existing) return existing;
    const key = createIdempotencyKey();
    idempotencyRef.current.set(intent, key);
    return key;
  };

  const approveMutation = useMutation({
    mutationFn: async (payload: ApproveQuotaRequestFormValues) => {
      const intent = `approve:${JSON.stringify(payload)}`;
      const res = await approveQuotaRequestApi(payload, getIdempotencyKey(intent));
      idempotencyRef.current.delete(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.scopedAll(scope) });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (payload: RejectQuotaRequestFormValues) => {
      const intent = `reject:${JSON.stringify(payload)}`;
      const res = await rejectQuotaRequestApi(payload, getIdempotencyKey(intent));
      idempotencyRef.current.delete(intent);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.scopedAll(scope) });
    },
  });

  return {
    approveRequest: approveMutation.mutateAsync,
    isApproving: approveMutation.isPending,
    rejectRequest: rejectMutation.mutateAsync,
    isRejecting: rejectMutation.isPending,
  };
}
