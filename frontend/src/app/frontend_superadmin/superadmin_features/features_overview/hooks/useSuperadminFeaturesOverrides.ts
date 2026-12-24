// RESPONSIBILITY: Level 3 custom tenant/branch override mutations and bulk governance operations.
import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractFeaturesArray } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';
import { fetchTenantOverrides, saveTenantOverride, deleteTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type { FeaturePortalScope, FeatureTenantOption, ModuleDefinition, PlatformModuleState, TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { ALL_PORTAL_SUBMODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';
import { computeEffectiveAccess } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';
import { filterOutOverride, createOneClickOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';
import { useSuperadminFeaturesBulkOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesBulkOverrides';

const ALL_KNOWN_MODULES: readonly ModuleDefinition[] = [...ALL_16_LIBRARY_MODULES, ...ALL_PORTAL_SUBMODULES];

interface UseOverridesProps {
  platformStates: PlatformModuleState[];
  selectedTenant: FeatureTenantOption | undefined;
  selectedTenantId: string;
  selectedBranch: { id: string; name: string } | undefined;
  selectedBranchId: string;
  activeCatalog: readonly ModuleDefinition[];
  portalTab: FeaturePortalScope;
  togglePlatformDefault: (moduleId: string) => void;
  showNotification: (msg: string, type?: 'success' | 'info') => void;
}

export function useSuperadminFeaturesOverrides({
  platformStates, selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, activeCatalog, portalTab, togglePlatformDefault, showNotification,
}: UseOverridesProps) {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  const tRef = useRef(t);
  tRef.current = t;
  const [overrides, setOverrides] = useState<TenantModuleOverride[]>([]);
  const intentKeysRef = useRef<Map<string, string>>(new Map());
  const reloadOverrides = useCallback(async () => {
    const res = await fetchTenantOverrides();
    if (!res.success) throw new Error(tRef.current('toast_load_overrides_err'));
    const items = extractFeaturesArray<TenantModuleOverride>(res);
    if (items) setOverrides(items);
  }, []);
  useEffect(() => {
    let active = true;
    void fetchTenantOverrides().then((res) => {
        if (!res.success) throw new Error(tRef.current('toast_load_overrides_err'));
        const items = extractFeaturesArray<TenantModuleOverride>(res);
        if (active && items) setOverrides(items);
      }).catch(() => {
        toast.error(tRef.current('toast_load_overrides_err'), { id: 'superadmin:features_overview:load-overrides-error' });
      });
    return () => { active = false; };
  }, []);

  const runMutation = useCallback((
    intent: string,
    prev: TenantModuleOverride[],
    action: (key: string) => Promise<{ success: boolean; data?: TenantModuleOverride | { id: string }; message?: string }>,
    onOk: (data: TenantModuleOverride | { id: string } | undefined) => void,
    toastId: string,
  ) => {
    const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    void action(key)
      .then(({ success, data, message: safeFailure }) => { if (!success) throw new Error(safeFailure ?? t('toast_op_failed')); intentKeysRef.current.delete(intent); onOk(data); })
      .catch((err) => { setOverrides(prev); toast.error(err instanceof Error && err.message ? err.message : t('toast_op_failed'), { id: toastId }); });
  }, [t]);

  const saveOverride = useCallback(async (override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>): Promise<{ ok: boolean; errorMessage?: string }> => {
    const mod = ALL_KNOWN_MODULES.find((m) => m.id === override.moduleId);
    if (mod?.isCore) {
      const msg = t('core_module_locked_tooltip');
      toast.error(msg, { id: 'superadmin:features_overview:core-locked' });
      return { ok: false, errorMessage: msg };
    }
    const resolvedScope: FeaturePortalScope = override.portalScope ?? mod?.portalScope ?? 'BOTH';
    const prev = overrides;
    const optimistic: TenantModuleOverride = { ...override, portalScope: resolvedScope, id: `ovr_${Date.now()}`, updatedAt: new Date().toISOString(), updatedBy: 'superadmin' };
    setOverrides([optimistic, ...filterOutOverride(prev, override.tenantId, override.branchId, override.moduleId, resolvedScope)]);
    const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...payload } = optimistic;
    const intent = `save:${JSON.stringify(payload)}`;
    const key = intentKeysRef.current.get(intent) ?? createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    try {
      const { success, data, message: safeFailure } = await saveTenantOverride(payload, key);
      if (!success) {
        const msg = safeFailure ?? t('toast_op_failed');
        setOverrides(prev);
        toast.error(msg, { id: 'superadmin:features_overview:save-override-error' });
        return { ok: false, errorMessage: msg };
      }
      intentKeysRef.current.delete(intent);
      if (data && 'tenantId' in data) setOverrides((cur) => cur.map((o) => (o.id === optimistic.id ? data : o)));
      showNotification(`Custom override saved for ${override.moduleName}.`, 'success');
      return { ok: true };
    } catch {
      const msg = t('toast_op_failed');
      setOverrides(prev);
      toast.error(msg, { id: 'superadmin:features_overview:save-override-error' });
      return { ok: false, errorMessage: msg };
    }
  }, [overrides, showNotification, t]);

  const removeOverride = useCallback((overrideId: string) => {
    const prev = overrides;
    setOverrides(prev.filter((o) => o.id !== overrideId));
    runMutation(`del:${overrideId}`, prev, (key) => deleteTenantOverride(overrideId, key), () => showNotification('Custom override removed. Default governance restored.', 'info'), 'superadmin:features_overview:delete-override-error');
  }, [overrides, runMutation, showNotification]);

  const toggleLibraryModule = useCallback((moduleId: string) => {
    if (selectedTenantId === 'global' || !selectedTenant) { togglePlatformDefault(moduleId); return; }
    const mod = ALL_KNOWN_MODULES.find((m) => m.id === moduleId);
    if (!mod || mod.isCore) return;
    const scope: FeaturePortalScope = mod.portalScope ?? portalTab;
    const prev = overrides;
    const current = computeEffectiveAccess({ moduleId, platformStates, tenantPlanTier: selectedTenant.planTier, tenantId: selectedTenant.id, branchId: selectedBranch?.id, overrides: prev });
    const branchTarget = selectedBranchId !== 'all' ? selectedBranch : undefined;
    const optimistic = createOneClickOverride(moduleId, mod.name, current.effectiveAllowed, selectedTenant, branchTarget, scope);
    setOverrides([optimistic, ...filterOutOverride(prev, selectedTenant.id, branchTarget?.id, moduleId, scope)]);
    const { id: _id, updatedAt: _uAt, updatedBy: _uBy, ...payload } = optimistic;
    const label = optimistic.overrideStatus === 'Force_Enabled' ? 'Enabled' : 'Disabled';
    runMutation(
      `toggle:${JSON.stringify(payload)}`, prev, (key) => saveTenantOverride(payload, key),
      (data) => { if (data && 'tenantId' in data) setOverrides((cur) => cur.map((o) => (o.id === optimistic.id ? data : o))); showNotification(`${mod.name} is now ${label} for ${selectedTenant.name}.`, 'success'); },
      'superadmin:features_overview:toggle-override-error',
    );
  }, [selectedTenantId, selectedTenant, selectedBranchId, selectedBranch, portalTab, platformStates, overrides, togglePlatformDefault, runMutation, showNotification]);

  const resetModuleOverride = useCallback((moduleId: string) => {
    if (selectedTenantId === 'global' || !selectedTenant) return;
    const prev = overrides;
    const mod = ALL_KNOWN_MODULES.find((m) => m.id === moduleId);
    const scope: FeaturePortalScope = mod?.portalScope ?? portalTab;
    const branchTargetId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
    const matching = prev.find((o) => o.tenantId === selectedTenant.id && o.branchId === branchTargetId && o.moduleId === moduleId && (o.portalScope ?? 'BOTH') === scope);
    setOverrides(filterOutOverride(prev, selectedTenant.id, branchTargetId, moduleId, scope));
    if (!matching) { showNotification(`${mod?.name ?? 'Module'} reset to plan defaults.`, 'info'); return; }
    runMutation(`reset:${matching.id}`, prev, (key) => deleteTenantOverride(matching.id, key), () => showNotification(`${mod?.name ?? 'Module'} reset to plan defaults.`, 'info'), 'superadmin:features_overview:reset-override-error');
  }, [selectedTenantId, selectedTenant, selectedBranchId, portalTab, overrides, runMutation, showNotification]);

  const bulkOps = useSuperadminFeaturesBulkOverrides({ selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, activeCatalog, portalTab, overrides, setOverrides, reloadOverrides, showNotification });

  return { overrides, saveOverride, removeOverride, toggleLibraryModule, resetModuleOverride, reloadOverrides, ...bulkOps };
}
