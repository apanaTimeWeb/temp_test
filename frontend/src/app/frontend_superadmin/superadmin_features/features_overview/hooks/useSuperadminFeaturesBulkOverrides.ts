// RESPONSIBILITY: Idempotent bulk override & reset operations with partial-failure server resync (prevents optimistic rollback desync).
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { saveTenantOverride, deleteTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type {
  FeaturePortalScope,
  FeatureTenantOption,
  ModuleDefinition,
  TenantModuleOverride,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { createBulkOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';

interface UseBulkOverridesProps {
  selectedTenant: FeatureTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  activeCatalog: readonly ModuleDefinition[];
  portalTab: FeaturePortalScope;
  overrides: TenantModuleOverride[];
  setOverrides: Dispatch<SetStateAction<TenantModuleOverride[]>>;
  reloadOverrides: () => Promise<void>;
  showNotification: (msg: string, type?: 'success' | 'info') => void;
}

export function useSuperadminFeaturesBulkOverrides({
  selectedTenant,
  selectedTenantId,
  selectedBranch,
  selectedBranchId,
  activeCatalog,
  portalTab,
  overrides,
  setOverrides,
  reloadOverrides,
  showNotification,
}: UseBulkOverridesProps) {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');

  const performBulkOverride = useCallback(
    (status: 'Force_Enabled' | 'Force_Disabled', label: string) => {
      if (selectedTenantId === 'global' || !selectedTenant) return;
      const branchTarget = selectedBranchId !== 'all' ? selectedBranch : undefined;
      const newItems = createBulkOverrides(status, label, selectedTenant, branchTarget, activeCatalog, portalTab);
      const targetIds = new Set(newItems.map((i) => i.moduleId));
      const scopeMatch = (o: TenantModuleOverride) =>
        o.tenantId === selectedTenant.id &&
        (o.branchId ?? '') === (branchTarget?.id ?? '') &&
        targetIds.has(o.moduleId) &&
        (o.portalScope ?? 'BOTH') === portalTab;

      setOverrides((prev) => [...newItems, ...prev.filter((o) => !scopeMatch(o))]);
      const statusWord = status === 'Force_Enabled' ? 'enabled' : 'disabled';

      void Promise.allSettled(
        newItems.map((item) => {
          const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = item;
          return saveTenantOverride(strictPayload, createIdempotencyKey());
        }),
      ).then(async (settled) => {
        const persisted: TenantModuleOverride[] = [];
        let failCount = 0;
        for (const outcome of settled) {
          if (outcome.status === 'fulfilled' && outcome.value.success) persisted.push(outcome.value.data);
          else failCount += 1;
        }
        if (failCount === 0) {
          setOverrides((prev) => [...persisted, ...prev.filter((o) => !scopeMatch(o))]);
          showNotification(`${persisted.length} modules force-${statusWord} for ${selectedTenant.name}.`, 'success');
          return;
        }
        await reloadOverrides().catch((err) => logger.warn('Failed to reload feature overrides after partial bulk update', { error: err instanceof Error ? err.message : String(err) }));
        toast.error(t('toast_bulk_partial_err', { saved: persisted.length, failed: failCount }), {
          id: 'superadmin:features_overview:bulk-override-error',
        });
      });
    },
    [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, activeCatalog, portalTab, setOverrides, reloadOverrides, showNotification, t],
  );

  const resetAllForCurrentScope = useCallback(() => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    const catalogIds = new Set(activeCatalog.map((m) => m.id));
    const toDelete = overrides.filter(
      (o) =>
        o.tenantId === selectedTenant.id &&
        (branchTargetId ? o.branchId === branchTargetId : !o.branchId) &&
        catalogIds.has(o.moduleId) &&
        (o.portalScope ?? 'BOTH') === portalTab,
    );
    if (toDelete.length === 0) {
      showNotification(`All module overrides cleared for ${selectedTenant.name}. Restored to plan defaults.`, 'info');
      return;
    }
    const delIds = new Set(toDelete.map((o) => o.id));
    setOverrides((prev) => prev.filter((o) => !delIds.has(o.id)));

    void Promise.allSettled(
      toDelete.map((o) => deleteTenantOverride(o.id, createIdempotencyKey())),
    ).then(async (settled) => {
      let okCount = 0;
      let failCount = 0;
      for (const outcome of settled) {
        if (outcome.status === 'fulfilled' && outcome.value.success) okCount += 1;
        else failCount += 1;
      }
      if (failCount === 0) {
        showNotification(`All ${okCount} module overrides cleared for ${selectedTenant.name}. Restored to plan defaults.`, 'info');
        return;
      }
      await reloadOverrides().catch((err) => logger.warn('Failed to reload feature overrides after partial bulk reset', { error: err instanceof Error ? err.message : String(err) }));
      toast.error(t('toast_bulk_reset_partial_err', { removed: okCount, failed: failCount }), {
        id: 'superadmin:features_overview:bulk-reset-error',
      });
    });
  }, [selectedTenantId, selectedTenant, selectedBranchId, activeCatalog, portalTab, overrides, setOverrides, reloadOverrides, showNotification, t]);

  const clearOverridesByIds = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setOverrides((prev) => prev.filter((o) => !idSet.has(o.id)));
    const settled = await Promise.allSettled(ids.map((id) => deleteTenantOverride(id, createIdempotencyKey())));
    const failCount = settled.filter((s) => !(s.status === 'fulfilled' && s.value.success)).length;
    if (failCount > 0) {
      await reloadOverrides().catch((err) => logger.warn('Failed to reload feature overrides after partial clear', { error: err instanceof Error ? err.message : String(err) }));
      toast.error(t('toast_bulk_reset_partial_err', { removed: ids.length - failCount, failed: failCount }), {
        id: 'superadmin:features_overview:clear-children-error',
      });
    }
  }, [setOverrides, reloadOverrides, t]);

  return {
    enableAllForCurrentScope: () => performBulkOverride('Force_Enabled', 'enabled'),
    disableAllForCurrentScope: () => performBulkOverride('Force_Disabled', 'disabled'),
    resetAllForCurrentScope,
    clearOverridesByIds,
  };
}
