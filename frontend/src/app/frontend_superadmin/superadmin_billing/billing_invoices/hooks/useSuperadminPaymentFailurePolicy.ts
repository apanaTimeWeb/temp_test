// RESPONSIBILITY: TanStack Query orchestration and retry-safe idempotent mutation for payment failure policy.
// DATA FLOW: superadmin_billing_invoices.api.ts -> useSuperadminPaymentFailurePolicy.ts -> SuperadminPaymentFailureRulesModal
import { useRef, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  fetchPaymentFailurePolicy,
  updatePaymentFailurePolicy,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import {
  SUPERADMIN_BILLING_INVOICES_QUERY_KEYS,
  type BillingInvoicesQueryScope,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.query_keys';
import { BillingInvoicesRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';

function readSessionScope(): BillingInvoicesQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminPaymentFailurePolicy(enabled: boolean) {
  const queryClient = useQueryClient();
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const scope = useMemo(() => readSessionScope(), []);
  const idempKeyRef = useRef<string | null>(null);
  const policyKey = useMemo(
    () => [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedAll(scope), 'failure-policy'] as const,
    [scope],
  );

  const policyQuery = useQuery({
    queryKey: policyKey,
    enabled,
    queryFn: async () => {
      const res = await fetchPaymentFailurePolicy();
      if (!res || typeof res !== 'object') return null;
      if ('success' in res && res.success === false) {
        throw new BillingInvoicesRequestError('Failed to fetch payment failure policy', res.statusCode, res.errorCode);
      }
      const data = ('data' in res && res.data && typeof res.data === 'object' ? res.data : res) as Record<string, unknown>;
      return {
        graceDays: typeof data.graceDaysBeforeSuspension === 'number'
          ? data.graceDaysBeforeSuspension
          : typeof data.graceDays === 'number'
            ? data.graceDays
            : 7,
        maxRetries: typeof data.maxRetries === 'number' ? data.maxRetries : 3,
        retryIntervalHours: typeof data.retryIntervalHours === 'number' ? data.retryIntervalHours : 24,
        autoSuspendOnFinalFailure: typeof data.autoSuspendOnFinalFailure === 'boolean' ? data.autoSuspendOnFinalFailure : true,
        notifyWhatsappOnFailure: typeof data.notifyWhatsappOnFailure === 'boolean' ? data.notifyWhatsappOnFailure : true,
        notifyEmailOnFailure: typeof data.notifyEmailOnFailure === 'boolean' ? data.notifyEmailOnFailure : true,
      };
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (params: { graceDays: number; maxRetries: number }) => {
      const key = idempKeyRef.current ?? createIdempotencyKey();
      idempKeyRef.current = key;
      const existing = policyQuery.data;
      const res = await updatePaymentFailurePolicy(
        {
          maxRetries: params.maxRetries,
          retryIntervalHours: existing?.retryIntervalHours ?? 24,
          graceDaysBeforeSuspension: params.graceDays,
          autoSuspendOnFinalFailure: existing?.autoSuspendOnFinalFailure ?? true,
          notifyWhatsappOnFailure: existing?.notifyWhatsappOnFailure ?? true,
          notifyEmailOnFailure: existing?.notifyEmailOnFailure ?? true,
        },
        key,
      );
      if (!res.success) {
        throw new BillingInvoicesRequestError('Failed to save payment failure policy', res.statusCode, res.errorCode);
      }
      return res;
    },
    onSuccess: () => {
      idempKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: policyKey });
      toast.success(tCopy('INVOICES.TOAST_POLICY_SAVED'), { id: 'superadmin:billing_invoices:failure-policy-saved' });
    },
    onError: () => {
      toast.error(tCopy('INVOICES.TOAST_POLICY_ERR'), {
        id: 'superadmin:billing_invoices:failure-policy-error',
      });
    },
  });

  const savePolicy = useCallback(async (params: { graceDays: number; maxRetries: number }) => {
    await saveMutation.mutateAsync(params);
  }, [saveMutation]);

  const resetSaveIntent = useCallback(() => {
    idempKeyRef.current = null;
  }, []);

  return {
    policy: policyQuery.data,
    refetchPolicy: policyQuery.refetch,
    isFetchingPolicy: policyQuery.isFetching,
    savePolicy,
    resetSaveIntent,
    isSavingPolicy: saveMutation.isPending,
  };
}
