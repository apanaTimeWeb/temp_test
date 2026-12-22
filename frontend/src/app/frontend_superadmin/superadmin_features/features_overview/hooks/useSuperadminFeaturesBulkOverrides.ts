// RESPONSIBILITY: Bulk override and scope-reset operations for SuperAdmin Feature Governance.
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { saveTenantOverride, deleteTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type {
  FeaturePortalScope,
  FeatureTenantOption,
  ModuleDefinition,
  TenantModuleOverride,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import {
  filterOutOverride,
  createBulkOverrides,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';

interface UseBulkOverridesProps {
  selectedTenant: FeatureTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  activeCatalog: readonly ModuleDefinition[];
  portalTab: FeaturePortalScope;
  overrides: TenantModuleOverride[];
  setOverrides: Dispatch<SetStateAction<TenantModuleOverride[]>>;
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
  showNotification,
}: UseBulkOverridesProps) {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  const performBulkOverride = useCallback(
    (status: 'Force_Enabled' | 'Force_Disabled', label: string) => {
      if (selectedTenantId === 'global' || !selectedTenant) return;
      const previousOverrides = overrides;
      const branchTarget = selectedBranchId !== 'all' ? selectedBranch : undefined;
      const newItems = createBulkOverrides(status, label, selectedTenant, branchTarget, activeCatalog, portalTab);
      const targetIds = new Set(newItems.map((i) => i.moduleId));

      setOverrides([
        ...newItems,
        ...previousOverrides.filter(
          (o) =>
            !(
              o.tenantId === selectedTenant.id &&
              (o.branchId ?? '') === (branchTarget?.id ?? '') &&
              targetIds.has(o.moduleId) &&
              (o.portalScope ?? 'BOTH') === portalTab
            ),
        ),
      ]);
      const statusWord = status === 'Force_Enabled' ? 'enabled' : 'disabled';
      void Promise.all(
        newItems.map((item) => {
          const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = item;
          return saveTenantOverride(strictPayload);
        }),
      )
        .then((results) => {
          const failed = results.find((r) => !r.success);
          if (failed) throw new Error(t('toast_bulk_override_err'));
          const persisted = results.map((r) => r.data);
          setOverrides((prev) => [
            ...persisted,
            ...prev.filter(
              (o) =>
                !(
                  o.tenantId === selectedTenant.id &&
                  (o.branchId ?? '') === (branchTarget?.id ?? '') &&
                  targetIds.has(o.moduleId) &&
                  (o.portalScope ?? 'BOTH') === portalTab
                ),
            ),
          ]);
          showNotification(`${newItems.length} modules force-${statusWord} for ${selectedTenant.name}.`, 'success');
        })
        .catch(() => {
          setOverrides(previousOverrides);
          toast.error(t('toast_bulk_override_err'), {
            id: 'superadmin:features_overview:bulk-override-error',
          });
        });
    },
    [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, activeCatalog, portalTab, overrides, setOverrides, showNotification, t]
  );

  const resetAllForCurrentScope = useCallback(() => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const previousOverrides = overrides;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    const catalogIds = new Set(activeCatalog.map((m) => m.id));
    const toDelete = previousOverrides.filter(
      (o) =>
        o.tenantId === selectedTenant.id &&
        (branchTargetId ? o.branchId === branchTargetId : !o.branchId) &&
        catalogIds.has(o.moduleId) &&
        (o.portalScope ?? 'BOTH') === portalTab,
    );
    setOverrides(
      previousOverrides.filter(
        (o) =>
          !(
            o.tenantId === selectedTenant.id &&
            (o.branchId ?? '') === (branchTargetId ?? '') &&
            catalogIds.has(o.moduleId) &&
            (o.portalScope ?? 'BOTH') === portalTab
          ),
      ),
    );
    if (toDelete.length > 0) {
      void Promise.all(toDelete.map((o) => deleteTenantOverride(o.id)))
        .then((results) => {
          const failed = results.find((r) => !r.success);
          if (failed) throw new Error(t('toast_bulk_reset_err'));
          showNotification(`All module overrides cleared for ${selectedTenant.name}. Restored to plan defaults.`, 'info');
        })
        .catch(() => {
          setOverrides(previousOverrides);
          toast.error(t('toast_bulk_reset_err'), {
            id: 'superadmin:features_overview:bulk-reset-error',
          });
        });
    } else {
      showNotification(`All module overrides cleared for ${selectedTenant.name}. Restored to plan defaults.`, 'info');
    }
  }, [selectedTenantId, selectedTenant, selectedBranchId, activeCatalog, portalTab, overrides, setOverrides, showNotification, t]);

  return {
    enableAllForCurrentScope: () => performBulkOverride('Force_Enabled', 'enabled'),
    disableAllForCurrentScope: () => performBulkOverride('Force_Disabled', 'disabled'),
    resetAllForCurrentScope,
  };
}
