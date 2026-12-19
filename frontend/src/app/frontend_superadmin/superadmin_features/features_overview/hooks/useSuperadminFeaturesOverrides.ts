// RESPONSIBILITY: Level 3 custom tenant/branch override mutations and bulk governance operations.
import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractFeaturesArray } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';
import { fetchTenantOverrides, saveTenantOverride, deleteTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type { PlatformModuleState, TenantModuleOverride, FeatureTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { computeEffectiveAccess } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';
import { filterOutOverride, createOneClickOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';
import { useSuperadminFeaturesBulkOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesBulkOverrides';

interface UseOverridesProps {
  platformStates: PlatformModuleState[];
  selectedTenant: FeatureTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  togglePlatformDefault: (moduleId: string) => void;
  showNotification: (msg: string, type?: 'success' | 'info') => void;
}

export function useSuperadminFeaturesOverrides({
  platformStates, selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, togglePlatformDefault, showNotification,
}: UseOverridesProps) {
  const [overrides, setOverrides] = useState<TenantModuleOverride[]>([]);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const reloadOverrides = useCallback(async () => {
    const res = await fetchTenantOverrides();
    if (!res.success) throw new Error(res.message || 'Failed to load overrides');
    const items = extractFeaturesArray<TenantModuleOverride>(res);
    if (items) setOverrides(items);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchTenantOverrides()
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Failed to load overrides');
        const items = extractFeaturesArray<TenantModuleOverride>(res);
        if (active && items) setOverrides(items);
      })
      .catch((err) => {
        toast.error('Failed to load overrides', { id: 'superadmin:features_overview:load-overrides-error' });
      });
    return () => { active = false; };
  }, []);

  const saveOverride = useCallback((override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>) => {
    const previousOverrides = overrides;
    const newOverride: TenantModuleOverride = { ...override, id: `ovr_${Date.now()}`, updatedAt: new Date().toISOString(), updatedBy: 'superadmin' };
    setOverrides([newOverride, ...filterOutOverride(previousOverrides, override.tenantId, override.branchId, override.moduleId)]);
    const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = newOverride;
    const intent = `save:${JSON.stringify(strictPayload)}`;
    const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    void saveTenantOverride(strictPayload, key)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Operation failed');
        intentKeysRef.current.delete(intent);
        if (res.data?.id) {
          setOverrides((prev) => prev.map((o) => (o.id === newOverride.id ? res.data : o)));
        }
        showNotification(`Custom override saved for ${override.moduleName}.`, 'success');
      })
      .catch((err) => {
        setOverrides(previousOverrides);
        toast.error('Operation failed', { id: 'superadmin:features_overview:save-override-error' });
      });
  }, [overrides, showNotification]);

  const removeOverride = useCallback((overrideId: string) => {
    const previousOverrides = overrides;
    setOverrides(previousOverrides.filter((o) => o.id !== overrideId));
    const intent = `del:${overrideId}`;
    const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    void deleteTenantOverride(overrideId, key)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Operation failed');
        intentKeysRef.current.delete(intent);
        showNotification('Custom override removed. Default governance restored.', 'info');
      })
      .catch((err) => {
        setOverrides(previousOverrides);
        toast.error('Operation failed', { id: 'superadmin:features_overview:delete-override-error' });
      });
  }, [overrides, showNotification]);

  const toggleLibraryModule = useCallback((moduleId: string) => {
    if (selectedTenantId === 'global' || !selectedTenant) { togglePlatformDefault(moduleId); return; }
    const mod = ALL_16_LIBRARY_MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    const previousOverrides = overrides;
    const currentEffective = computeEffectiveAccess({ moduleId, platformStates, tenantPlanTier: selectedTenant.planTier, tenantId: selectedTenant.id, branchId: selectedBranch?.id, overrides: previousOverrides });
    const branchTarget = selectedBranchId !== 'all' ? selectedBranch : undefined;
    const newOverride = createOneClickOverride(moduleId, mod.name, currentEffective.effectiveAllowed, selectedTenant, branchTarget);
    setOverrides([newOverride, ...filterOutOverride(previousOverrides, selectedTenant.id, branchTarget?.id, moduleId)]);
    const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...strictPayload } = newOverride;
    const label = newOverride.overrideStatus === 'Force_Enabled' ? 'Enabled' : 'Disabled';
    const intent = `toggle:${JSON.stringify(strictPayload)}`;
    const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    void saveTenantOverride(strictPayload, key)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Operation failed');
        intentKeysRef.current.delete(intent);
        if (res.data?.id) {
          setOverrides((prev) => prev.map((o) => (o.id === newOverride.id ? res.data : o)));
        }
        showNotification(`${mod.name} is now ${label} for ${selectedTenant.name}.`, 'success');
      })
      .catch((err) => {
        setOverrides(previousOverrides);
        toast.error('Operation failed', { id: 'superadmin:features_overview:toggle-override-error' });
      });
  }, [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, platformStates, overrides, togglePlatformDefault, showNotification]);

  const resetModuleOverride = useCallback((moduleId: string) => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const previousOverrides = overrides;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    const matching = previousOverrides.find((o) => o.tenantId === selectedTenant.id && o.branchId === branchTargetId && o.moduleId === moduleId);
    setOverrides(filterOutOverride(previousOverrides, selectedTenant.id, branchTargetId, moduleId));
    const mod = ALL_16_LIBRARY_MODULES.find((m) => m.id === moduleId);
    if (matching) {
      const intent = `reset:${matching.id}`;
      const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
      intentKeysRef.current.set(intent, key);
      void deleteTenantOverride(matching.id, key)
        .then((res) => {
          if (!res.success) throw new Error(res.message || 'Operation failed');
          intentKeysRef.current.delete(intent);
          showNotification(`${mod?.name ?? 'Module'} reset to plan defaults.`, 'info');
        })
        .catch((err) => {
          setOverrides(previousOverrides);
          toast.error('Operation failed', { id: 'superadmin:features_overview:reset-override-error' });
        });
    } else {
      showNotification(`${mod?.name ?? 'Module'} reset to plan defaults.`, 'info');
    }
  }, [selectedTenantId, selectedTenant, selectedBranchId, overrides, showNotification]);

  const bulkOps = useSuperadminFeaturesBulkOverrides({ selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, overrides, setOverrides, showNotification });

  return { overrides, saveOverride, removeOverride, toggleLibraryModule, resetModuleOverride, reloadOverrides, ...bulkOps };
}
