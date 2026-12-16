// RESPONSIBILITY: TanStack Query orchestration and idempotent mutation for payment failure policy.
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminPaymentFailurePolicy.ts -> SuperadminPaymentFailureRulesModal
import { useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchPaymentFailurePolicy,
  updatePaymentFailurePolicy,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';

export function useSuperadminPaymentFailurePolicy(enabled: boolean) {
  const queryClient = useQueryClient();
  const idempKeyRef = useRef<string | null>(null);

  const policyQuery = useQuery({
    queryKey: [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all, 'failure-policy'] as const,
    enabled,
    queryFn: async () => {
      const res = await fetchPaymentFailurePolicy();
      if (!res || typeof res !== 'object') return null;
      if ('success' in res && res.success === false) {
        throw new Error(res.message || 'Failed to fetch payment failure policy');
      }
      const data = ('data' in res && res.data && typeof res.data === 'object' ? res.data : res) as Record<string, unknown>;
      return {
        graceDays: typeof data.graceDaysBeforeSuspension === 'number'
          ? data.graceDaysBeforeSuspension
          : typeof data.graceDays === 'number'
            ? data.graceDays
            : 7,
        maxRetries: typeof data.maxRetries === 'number' ? data.maxRetries : 3,
      };
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (params: { graceDays: number; maxRetries: number }) => {
      if (!idempKeyRef.current) idempKeyRef.current = createIdempotencyKey();
      const res = await updatePaymentFailurePolicy(
        {
          maxRetries: params.maxRetries,
          retryIntervalHours: 24,
          graceDaysBeforeSuspension: params.graceDays,
          autoSuspendOnFinalFailure: true,
          notifyWhatsappOnFailure: true,
          notifyEmailOnFailure: true,
        },
        idempKeyRef.current,
      );
      if (!res.success) {
        throw new Error(res.message || 'Failed to save payment failure policy');
      }
      return res;
    },
    onSuccess: () => {
      idempKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all, 'failure-policy'] });
      toast.success('Payment failure policy saved.', { id: 'superadmin:billing_invoices:failure-policy-saved' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save payment failure policy', {
        id: 'superadmin:billing_invoices:failure-policy-error',
      });
    },
  });

  const savePolicy = useCallback(async (params: { graceDays: number; maxRetries: number }) => {
    idempKeyRef.current = createIdempotencyKey();
    await saveMutation.mutateAsync(params);
  }, [saveMutation]);

  return {
    policy: policyQuery.data,
    refetchPolicy: policyQuery.refetch,
    isFetchingPolicy: policyQuery.isFetching,
    savePolicy,
    isSavingPolicy: saveMutation.isPending,
  };
}
