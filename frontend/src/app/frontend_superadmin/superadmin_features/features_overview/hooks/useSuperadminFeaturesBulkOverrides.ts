// RESPONSIBILITY: Bulk override and scope-reset operations for SuperAdmin Feature Governance.
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import type { TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import type { MockTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/mocks/fixtures/superadmin_features_overview.fixtures';
import {
  filterOutOverride,
  createBulkOverrides,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';

interface UseBulkOverridesProps {
  selectedTenant: MockTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  setOverrides: Dispatch<SetStateAction<TenantModuleOverride[]>>;
  showNotification: (msg: string, type?: 'success' | 'info') => void;
}

export function useSuperadminFeaturesBulkOverrides({
  selectedTenant,
  selectedTenantId,
  selectedBranch,
  selectedBranchId,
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
      const statusWord = status === 'Force_Enabled' ? 'enabled' : 'disabled';
      showNotification(`All 16 modules force-${statusWord} for ${selectedTenant.name}.`, 'success');
    },
    [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, setOverrides, showNotification]
  );

  const resetAllForCurrentScope = useCallback(() => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    setOverrides((prev) => filterOutOverride(prev, selectedTenant.id, branchTargetId));
    showNotification(`All module overrides cleared for ${selectedTenant.name}. Restored to plan defaults.`, 'info');
  }, [selectedTenantId, selectedTenant, selectedBranchId, setOverrides, showNotification]);

  return {
    enableAllForCurrentScope: () => performBulkOverride('Force_Enabled', 'enabled'),
    disableAllForCurrentScope: () => performBulkOverride('Force_Disabled', 'disabled'),
    resetAllForCurrentScope,
  };
}
