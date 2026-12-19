// RESPONSIBILITY: Own TanStack Query v5 lifecycle mutations with UUIDv4 Idempotency-Key reuse on retry and cache invalidation.
// DATA FLOW: Modal submit -> useSuperadminSubscriptionsOverviewMutations -> api -> QueryClient invalidation & deduplicated toast.
'use client';

import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  applySubscriptionAction,
  createSubscription,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.query_keys';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  buildSubscriptionActionPayload,
  buildSubscriptionCreatePayload,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPayloads';

interface UseSubscriptionsMutationsParams {
  onActionSuccess: () => void;
  onCreateSuccess: () => void;
}

/**
 * Manages create and lifecycle action mutations with single-intent idempotency keys and layered error messaging.
 */
export function useSuperadminSubscriptionsOverviewMutations({
  onActionSuccess,
  onCreateSuccess,
}: UseSubscriptionsMutationsParams) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const queryClient = useQueryClient();
  const actionKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);

  const actionMutation = useMutation({
    mutationFn: async (params: { updated: SuperadminSubscriptionRecord; reason?: string }) => {
      const key = actionKeyRef.current ?? createIdempotencyKey();
      actionKeyRef.current = key;
      const actionPayload = buildSubscriptionActionPayload(params.updated, params.reason);
      const res = await applySubscriptionAction(actionPayload, key);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.message || t('COPY.ERROR_UPDATE_FAILED'));
      }
      return {
        updated: params.updated,
        serverMessage: res && typeof res === 'object' && 'message' in res && typeof res.message === 'string'
          ? res.message
          : '',
      };
    },
    onSuccess: ({ updated, serverMessage }) => {
      actionKeyRef.current = null;
      onActionSuccess();
      toast.success(
        serverMessage || t('COPY.TOAST_SUBSCRIPTION_UPDATED', { tenant: updated.tenant }),
        { id: `superadmin-subscription-updated-${updated.id}` },
      );
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all });
    },
    onError: (err, { updated }) => {
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      const msg = !isOnline
        ? t('COPY.ERROR_NETWORK')
        : err instanceof Error && err.message && !/failed to fetch/i.test(err.message)
          ? err.message
          : t('COPY.ERROR_UPDATE_FAILED');
      toast.error(msg, { id: `superadmin-subscription-update-error:${updated.id}` });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newSub: SuperadminSubscriptionRecord) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const createPayload = buildSubscriptionCreatePayload(newSub);
      const res = await createSubscription(createPayload, key);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.message || t('COPY.ERROR_CREATE_FAILED'));
      }
      return {
        newSub,
        serverMessage: res && typeof res === 'object' && 'message' in res && typeof res.message === 'string'
          ? res.message
          : '',
      };
    },
    onSuccess: ({ newSub, serverMessage }) => {
      createKeyRef.current = null;
      onCreateSuccess();
      toast.success(
        serverMessage || t('COPY.TOAST_SUBSCRIPTION_CREATED', { tenant: newSub.tenant }),
        { id: `superadmin-subscription-created-${newSub.tenant}` },
      );
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all });
    },
    onError: (err) => {
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      const msg = !isOnline
        ? t('COPY.ERROR_NETWORK')
        : err instanceof Error && err.message && !/failed to fetch/i.test(err.message)
          ? err.message
          : t('COPY.ERROR_CREATE_FAILED');
      toast.error(msg, { id: 'superadmin-subscription-create-error' });
    },
  });

  const resetActionIntentKey = () => {
    actionKeyRef.current = null;
  };

  const resetCreateIntentKey = () => {
    createKeyRef.current = null;
  };

  return {
    actionMutation,
    createMutation,
    resetActionIntentKey,
    resetCreateIntentKey,
  };
}
