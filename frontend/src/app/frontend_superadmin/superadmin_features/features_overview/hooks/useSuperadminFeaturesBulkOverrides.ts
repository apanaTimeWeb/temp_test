// RESPONSIBILITY: Bulk override and scope-reset operations for SuperAdmin Feature Governance.
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';
import { saveTenantOverride, deleteTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type { TenantModuleOverride, FeatureTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import {
  filterOutOverride,
  createBulkOverrides,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';

interface UseBulkOverridesProps {
  selectedTenant: FeatureTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  overrides: TenantModuleOverride[];
  setOverrides: Dispatch<SetStateAction<TenantModuleOverride[]>>;
  showNotification: (msg: string, type?: 'success' | 'info') => void;
}

export function useSuperadminFeaturesBulkOverrides({
  selectedTenant,
  selectedTenantId,
  selectedBranch,
  selectedBranchId,
  overrides,
  setOverrides,
  showNotification,
}: UseBulkOverridesProps) {
  const performBulkOverride = useCallback(
    (status: 'Force_Enabled' | 'Force_Disabled', label: string) => {
      if (selectedTenantId === 'global' || !selectedTenant) return;
      const branchTarget = selectedBranchId !== 'all' ? selectedBranch : undefined;
      const newItems = createBulkOverrides(status, label, selectedTenant, branchTarget);

      setOverrides((prev) => [
        ...newItems,
        ...filterOutOverride(prev, selectedTenant.id, branchTarget?.id),
      ]);
      void Promise.all(
        newItems.map((item) => {
          const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = item;
          return saveTenantOverride(strictPayload);
        }),
      )
        .then((results) => {
          const failed = results.find((r) => !r.success);
          if (failed) throw new Error(failed.message || 'Bulk override persistence failed');
          const persisted = results.map((r) => r.data);
          setOverrides((prev) => [
            ...persisted,
            ...filterOutOverride(prev, selectedTenant.id, branchTarget?.id),
          ]);
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : 'Bulk override persistence failed', {
            id: 'superadmin:features_overview:bulk-override-error',
          });
        });

      const statusWord = status === 'Force_Enabled' ? 'enabled' : 'disabled';
      showNotification(`All 16 modules force-${statusWord} for ${selectedTenant.name}.`, 'success');
    },
    [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, setOverrides, showNotification]
  );

  const resetAllForCurrentScope = useCallback(() => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    const toDelete = overrides.filter(
      (o) =>
        o.tenantId === selectedTenant.id &&
        (branchTargetId ? o.branchId === branchTargetId : !o.branchId),
    );
    setOverrides((prev) => filterOutOverride(prev, selectedTenant.id, branchTargetId));
    if (toDelete.length > 0) {
      void Promise.all(toDelete.map((o) => deleteTenantOverride(o.id)))
        .then((results) => {
          const failed = results.find((r) => !r.success);
          if (failed) throw new Error(failed.message || 'Bulk reset failed');
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : 'Bulk reset failed', {
            id: 'superadmin:features_overview:bulk-reset-error',
          });
        });
    }
    showNotification(`All module overrides cleared for ${selectedTenant.name}. Restored to plan defaults.`, 'info');
  }, [selectedTenantId, selectedTenant, selectedBranchId, overrides, setOverrides, showNotification]);

  return {
    enableAllForCurrentScope: () => performBulkOverride('Force_Enabled', 'enabled'),
    disableAllForCurrentScope: () => performBulkOverride('Force_Disabled', 'disabled'),
    resetAllForCurrentScope,
  };
}
