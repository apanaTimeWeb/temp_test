'use client';
// RESPONSIBILITY: Idempotent soft-delete & bonus reversal mutation for unredeemed referral accounts.

import { deleteAdminReferral } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import { ADMIN_FINANCE_REFERRALS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.query_keys';
import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { resolveAdminFinanceReferralsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/resolveAdminFinanceReferralsErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';

export function useAdminFinanceReferralsDeleteMutation(referrerUuidMap: Readonly<Record<number, string>>) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const queryClient = useQueryClient();
  const deleteKeyRef = useRef<{ backendId: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: ({ backendId, idempotencyKey }: { backendId: string; idempotencyKey: string }) =>
      deleteAdminReferral(backendId, idempotencyKey),
    onSuccess: () => {
      deleteKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_REFERRALS_QUERY_KEYS.all });
      void queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] });
      toast.success(t('DELETE_SUCCESS'), { id: 'admin-referrals-delete-success' });
    },
    onError: (err) => {
      toast.error(
        resolveAdminFinanceReferralsErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('DELETE_FAILED'),
        }),
        { id: 'admin-referrals-delete-error' },
      );
    },
  });

  const handleDeleteReferral = useCallback(
    async (referrer: AdminFinanceDemoReferrer): Promise<boolean> => {
      if (mutation.isPending) return false;
      if (referrer.redeemed > 0) {
        toast.error(t('DELETE_REDEEMED_BLOCKED'), { id: 'admin-referrals-delete-blocked' });
        return false;
      }
      const backendId = referrerUuidMap[referrer.id];
      if (!backendId) {
        toast.error(t('REDEEM_ID_MISSING'), { id: 'admin-referrals-delete-error' });
        return false;
      }
      if (deleteKeyRef.current?.backendId !== backendId) {
        deleteKeyRef.current = { backendId, key: createIdempotencyKey() };
      }
      try {
        await mutation.mutateAsync({ backendId, idempotencyKey: deleteKeyRef.current.key });
        return true;
      } catch {
        return false;
      }
    },
    [mutation, referrerUuidMap, t],
  );

  return { isDeleting: mutation.isPending, handleDeleteReferral };
}
