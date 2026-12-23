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
  dispatchSubscriptionWhatsappBatch,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.query_keys';
import {
  BulkWhatsappDispatchResponseSchema,
  type BulkWhatsappDispatchRequestDto,
  type BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  buildSubscriptionActionPayload,
  buildSubscriptionCreatePayload,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPayloads';
import {
  SubscriptionsOverviewRequestError,
  formatSubscriptionsOverviewErrorTag,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewError';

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
  const actionKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const whatsappKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const actionMutation = useMutation({
    mutationFn: async (params: { updated: SuperadminSubscriptionRecord; reason?: string }) => {
      const actionPayload = buildSubscriptionActionPayload(params.updated, params.reason);
      const sig = JSON.stringify(actionPayload);
      if (actionKeyRef.current?.sig !== sig) actionKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await applySubscriptionAction(actionPayload, actionKeyRef.current.key);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new SubscriptionsOverviewRequestError(t('COPY.ERROR_UPDATE_FAILED'), failure.statusCode, failure.errorCode);
      }
      return {
        updated: params.updated,
      };
    },
    onSuccess: ({ updated }) => {
      actionKeyRef.current = null;
      onActionSuccess();
      toast.success(
        t('COPY.TOAST_SUBSCRIPTION_UPDATED', { tenant: updated.tenant }),
        { id: `superadmin-subscription-updated-${updated.id}` },
      );
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all });
    },
    onError: (err, { updated }) => {
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      const base = isOnline ? t('COPY.ERROR_UPDATE_FAILED') : t('COPY.ERROR_NETWORK');
      toast.error(`${base}${isOnline ? formatSubscriptionsOverviewErrorTag(err) : ''}`, {
        id: `superadmin-subscription-update-error:${updated.id}`,
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newSub: SuperadminSubscriptionRecord) => {
      const createPayload = buildSubscriptionCreatePayload(newSub);
      const sig = JSON.stringify(createPayload);
      if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await createSubscription(createPayload, createKeyRef.current.key);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new SubscriptionsOverviewRequestError(t('COPY.ERROR_CREATE_FAILED'), failure.statusCode, failure.errorCode);
      }
      return {
        newSub,
      };
    },
    onSuccess: ({ newSub }) => {
      createKeyRef.current = null;
      onCreateSuccess();
      toast.success(
        t('COPY.TOAST_SUBSCRIPTION_CREATED', { tenant: newSub.tenant }),
        { id: `superadmin-subscription-created-${newSub.tenant}` },
      );
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all });
    },
    onError: (err) => {
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      const base = isOnline ? t('COPY.ERROR_CREATE_FAILED') : t('COPY.ERROR_NETWORK');
      toast.error(`${base}${isOnline ? formatSubscriptionsOverviewErrorTag(err) : ''}`, {
        id: 'superadmin-subscription-create-error',
      });
    },
  });

  const whatsappMutation = useMutation({
    mutationFn: async (payload: BulkWhatsappDispatchRequestDto): Promise<BulkWhatsappDispatchResponseDto> => {
      const sig = JSON.stringify(payload);
      if (whatsappKeyRef.current?.sig !== sig) whatsappKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await dispatchSubscriptionWhatsappBatch(payload, whatsappKeyRef.current.key);
      if (!res.success) {
        throw new SubscriptionsOverviewRequestError(t('COPY.ERROR_WA_BATCH_FAILED'), res.statusCode, res.errorCode);
      }
      const parsed = BulkWhatsappDispatchResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new SubscriptionsOverviewRequestError(t('COPY.ERROR_WA_BATCH_FAILED'), 502, 'INVALID_RESPONSE_SCHEMA');
      }
      return parsed.data;
    },
    onSuccess: (data) => {
      whatsappKeyRef.current = null;
      toast.success(t('COPY.TOAST_WA_BATCH_SUCCESS', { dispatched: data.dispatchedCount, skipped: data.skippedCount }), {
        id: `superadmin-subscription-wa-${data.batchId}`,
      });
    },
    onError: (err) => {
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      const base = isOnline ? t('COPY.ERROR_WA_BATCH_FAILED') : t('COPY.ERROR_NETWORK');
      toast.error(`${base}${isOnline ? formatSubscriptionsOverviewErrorTag(err) : ''}`, {
        id: 'superadmin-subscription-wa-error',
      });
    },
  });

  const resetActionIntentKey = () => { actionKeyRef.current = null; };
  const resetCreateIntentKey = () => { createKeyRef.current = null; };

  return { actionMutation, createMutation, whatsappMutation, resetActionIntentKey, resetCreateIntentKey };
}
