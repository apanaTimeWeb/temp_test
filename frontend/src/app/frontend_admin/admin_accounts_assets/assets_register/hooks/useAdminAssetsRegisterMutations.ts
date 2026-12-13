// hooks/useAdminAssetsRegisterMutations.ts
'use client';
import {
  createAdminAsset,
  updateAdminAssetAmc,
} from '@/app/frontend_admin/admin_accounts_assets/assets_register/api/admin_assets_register.api';
import type {
  AdminAssetRecord,
  CreateAssetPayload,
  UpdateAmcPayload,
} from '@/app/frontend_admin/admin_accounts_assets/assets_register/types/AdminAssetsRegisterTypes';
import { createIdempotencyKey } from '@/lib/api';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';

export function useAdminAssetsRegisterMutations(
  onAssetAdded: (asset: AdminAssetRecord) => void,
  onAssetUpdated: (id: string, updates: Partial<AdminAssetRecord>) => void
) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => {
    if (!keysRef.current[intent]) keysRef.current[intent] = createIdempotencyKey();
    return keysRef.current[intent];
  }, []);

  const clearKey = useCallback((intent: string) => {
    delete keysRef.current[intent];
  }, []);

  const handleCreateAsset = useCallback(
    async (payload: CreateAssetPayload) => {
      const intent = `create:${payload.assetCode}`;
      setIsSubmitting(true);
      try {
        const created = await createAdminAsset(payload, getKey(intent));
        clearKey(intent);
        onAssetAdded(created);
        toast.success(t('MODAL_ADD.SUCCESS_TOAST', { code: payload.assetCode }), {
          id: `asset-create-${payload.assetCode}`,
        });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to register asset', {
          id: `asset-create-err-${payload.assetCode}`,
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearKey, getKey, onAssetAdded, t]
  );

  const handleUpdateAmc = useCallback(
    async (payload: UpdateAmcPayload) => {
      const intent = `amc:${payload.assetId}`;
      setIsSubmitting(true);
      try {
        const updated = await updateAdminAssetAmc(payload, getKey(intent));
        clearKey(intent);
        onAssetUpdated(payload.assetId, updated);
        toast.success(t('MODAL_AMC.SUCCESS_TOAST', { name: payload.amcVendorName }), {
          id: `asset-amc-${payload.assetId}`,
        });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update AMC contract', {
          id: `asset-amc-err-${payload.assetId}`,
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearKey, getKey, onAssetUpdated, t]
  );

  return {
    isSubmitting,
    handleCreateAsset,
    handleUpdateAmc,
  };
}
