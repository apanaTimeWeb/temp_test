// RESPONSIBILITY: Level 3 custom tenant/branch override mutations and bulk governance operations.
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { fetchTenantOverrides, saveTenantOverride, deleteTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type { PlatformModuleState, TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { INITIAL_TENANT_OVERRIDES, type MockTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/mocks/fixtures/superadmin_features_overview.fixtures';
import { computeEffectiveAccess } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';
import { filterOutOverride, createOneClickOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';
import { useSuperadminFeaturesBulkOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesBulkOverrides';

interface UseOverridesProps {
  platformStates: PlatformModuleState[];
  selectedTenant: MockTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  togglePlatformDefault: (moduleId: string) => void;
  showNotification: (msg: string, type?: 'success' | 'info') => void;
}

export function useSuperadminFeaturesOverrides({
  platformStates, selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, togglePlatformDefault, showNotification,
}: UseOverridesProps) {
  const [overrides, setOverrides] = useState<TenantModuleOverride[]>(() =>
    isFrontendDemoModeEnabled() ? INITIAL_TENANT_OVERRIDES : [],
  );

  useEffect(() => {
    let active = true;
    void fetchTenantOverrides()
      .then((res) => {
        if (!res.success && !isFrontendDemoModeEnabled()) throw new Error(res.message || 'Failed to load overrides');
        const items = extractSuperadminArray<TenantModuleOverride>(res);
        if (active && items) setOverrides(items);
      })
      .catch((err) => {
        if (!isFrontendDemoModeEnabled()) {
          toast.error(err instanceof Error ? err.message : 'Failed to load overrides', { id: 'superadmin:features_overview:load-overrides-error' });
        }
      });
    return () => { active = false; };
  }, []);

  const saveOverride = useCallback((override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>) => {
    const newOverride: TenantModuleOverride = { ...override, id: `ovr_${Date.now()}`, updatedAt: new Date().toISOString(), updatedBy: 'superadmin@edulibra.com' };
    setOverrides((prev) => [newOverride, ...filterOutOverride(prev, override.tenantId, override.branchId, override.moduleId)]);
    const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = newOverride;
    void saveTenantOverride(strictPayload)
      .then((res) => { if (!res.success) throw new Error(res.message || 'Operation failed'); })
      .catch((err) => { toast.error(err instanceof Error ? err.message : 'Operation failed', { id: 'superadmin:features_overview:save-override-error' }); });
    showNotification(`Custom override saved for ${override.moduleName}.`, 'success');
  }, [showNotification]);

  const removeOverride = useCallback((overrideId: string) => {
    setOverrides((prev) => prev.filter((o) => o.id !== overrideId));
    void deleteTenantOverride(overrideId)
      .then((res) => { if (!res.success) throw new Error(res.message || 'Operation failed'); })
      .catch((err) => { toast.error(err instanceof Error ? err.message : 'Operation failed', { id: 'superadmin:features_overview:delete-override-error' }); });
    showNotification('Custom override removed. Default governance restored.', 'info');
  }, [showNotification]);

  const toggleLibraryModule = useCallback((moduleId: string) => {
    if (selectedTenantId === 'global' || !selectedTenant) { togglePlatformDefault(moduleId); return; }
    const mod = ALL_16_LIBRARY_MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    const currentEffective = computeEffectiveAccess({ moduleId, platformStates, tenantPlanTier: selectedTenant.planTier, tenantId: selectedTenant.id, branchId: selectedBranch?.id, overrides });
    const branchTarget = selectedBranchId !== 'all' ? selectedBranch : undefined;
    const newOverride = createOneClickOverride(moduleId, mod.name, currentEffective.effectiveAllowed, selectedTenant, branchTarget);
    setOverrides((prev) => [newOverride, ...filterOutOverride(prev, selectedTenant.id, branchTarget?.id, moduleId)]);
    const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = newOverride;
    void saveTenantOverride(strictPayload)
      .then((res) => { if (!res.success) throw new Error(res.message || 'Operation failed'); })
      .catch((err) => { toast.error(err instanceof Error ? err.message : 'Operation failed', { id: 'superadmin:features_overview:toggle-override-error' }); });
    const label = newOverride.overrideStatus === 'Force_Enabled' ? 'Enabled' : 'Disabled';
    showNotification(`${mod.name} is now ${label} for ${selectedTenant.name}.`, 'success');
  }, [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, platformStates, overrides, togglePlatformDefault, showNotification]);

  const resetModuleOverride = useCallback((moduleId: string) => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    const matching = overrides.find((o) => o.tenantId === selectedTenant.id && o.branchId === branchTargetId && o.moduleId === moduleId);
    setOverrides((prev) => filterOutOverride(prev, selectedTenant.id, branchTargetId, moduleId));
    if (matching) {
      void deleteTenantOverride(matching.id)
        .then((res) => { if (!res.success) throw new Error(res.message || 'Operation failed'); })
        .catch((err) => { toast.error(err instanceof Error ? err.message : 'Operation failed', { id: 'superadmin:features_overview:reset-override-error' }); });
    }
    const mod = ALL_16_LIBRARY_MODULES.find((m) => m.id === moduleId);
    showNotification(`${mod?.name ?? 'Module'} reset to plan defaults.`, 'info');
  }, [selectedTenantId, selectedTenant, selectedBranchId, overrides, showNotification]);

  const bulkOps = useSuperadminFeaturesBulkOverrides({ selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, setOverrides, showNotification });

  return { overrides, saveOverride, removeOverride, toggleLibraryModule, resetModuleOverride, ...bulkOps };
}
