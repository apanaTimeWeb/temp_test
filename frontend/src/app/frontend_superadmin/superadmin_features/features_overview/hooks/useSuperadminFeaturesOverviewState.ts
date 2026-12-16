// RESPONSIBILITY: Comprehensive state orchestration for SuperAdmin Feature & Module Governance.
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchPlatformModuleStates, fetchFeatureTenants, updatePlatformToggle } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import type { PlatformModuleState, ModuleDefinition, TenantModuleOverride, FeatureTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { buildComputedFeatureModules, filterFeatureModules } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_filter_utils';
import { useSuperadminFeaturesOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverrides';

const DEFAULT_STATES = (): PlatformModuleState[] =>
  ALL_16_LIBRARY_MODULES.map((mod) => ({
    moduleId: mod.id, platformDefault: true, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true,
  }));

export function useSuperadminFeaturesOverviewState() {
  const [platformStates, setPlatformStates] = useState<PlatformModuleState[]>(DEFAULT_STATES);
  const [tenantsList, setTenantsList] = useState<FeatureTenantOption[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);

  const loadStatesAndTenants = useCallback(async (isMountedRef?: { active: boolean }) => {
    setLoadError(null);
    const [statesRes, tenantsRes] = await Promise.allSettled([
      fetchPlatformModuleStates(),
      fetchFeatureTenants(),
    ]);
    if (isMountedRef && !isMountedRef.active) return;

    if (statesRes.status === 'fulfilled') {
      const res = statesRes.value;
      if (!res.success) {
        const err = new Error(res.message || 'Failed to load feature states');
        setLoadError(err);
        toast.error(err.message, { id: 'superadmin:features_overview:load-states-error' });
      } else {
        const items = extractSuperadminArray(res);
        if (items && items.length > 0) {
          const byId = new Map((items as PlatformModuleState[]).map((item) => [item.moduleId, item]));
          setPlatformStates(ALL_16_LIBRARY_MODULES.map((mod) => byId.get(mod.id) ?? {
            moduleId: mod.id, platformDefault: true, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true,
          }));
        }
      }
    } else {
      const err = statesRes.reason instanceof Error ? statesRes.reason : new Error('Failed to load feature states');
      setLoadError(err);
      toast.error(err.message, { id: 'superadmin:features_overview:load-states-error' });
    }

    if (tenantsRes.status === 'fulfilled') {
      const res = tenantsRes.value;
      if (!res.success) {
        toast.error(res.message || 'Failed to load tenant directory', { id: 'superadmin:features_overview:load-tenants-error' });
      } else if (Array.isArray(res.data)) {
        setTenantsList(res.data);
      }
    } else {
      const err = tenantsRes.reason instanceof Error ? tenantsRes.reason : new Error('Failed to load tenant directory');
      toast.error(err.message, { id: 'superadmin:features_overview:load-tenants-error' });
    }
  }, []);

  useEffect(() => {
    const marker = { active: true };
    void loadStatesAndTenants(marker);
    return () => { marker.active = false; };
  }, [loadStatesAndTenants]);

  const [selectedTenantId, setSelectedTenantId] = useState<string>('global');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [targetModule, setTargetModule] = useState<ModuleDefinition | null>(null);
  const notifyTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (notifyTimerRef.current !== null) window.clearTimeout(notifyTimerRef.current); }, []);

  const showNotification = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setNotification({ message, type });
    if (notifyTimerRef.current !== null) window.clearTimeout(notifyTimerRef.current);
    notifyTimerRef.current = window.setTimeout(() => setNotification(null), 3500);
  }, []);

  const selectedTenant: FeatureTenantOption | undefined = useMemo(() => tenantsList.find((t) => t.id === selectedTenantId), [tenantsList, selectedTenantId]);
  const selectedBranch = useMemo(() => (!selectedTenant || selectedBranchId === 'all' ? undefined : (selectedTenant.branches ?? []).find((b) => b.id === selectedBranchId)), [selectedTenant, selectedBranchId]);

  const togglePlatformDefault = useCallback((moduleId: string) => {
    const previousStates = platformStates;
    const current = previousStates.find((s) => s.moduleId === moduleId);
    if (!current) return;
    const next = !current.platformDefault;
    setPlatformStates(previousStates.map((s) => (s.moduleId === moduleId ? { ...s, platformDefault: next } : s)));
    void updatePlatformToggle(moduleId, 'platformDefault', next)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Operation failed');
        showNotification('Platform default killswitch updated.', 'info');
      })
      .catch((err) => {
        setPlatformStates(previousStates);
        toast.error(err instanceof Error ? err.message : 'Operation failed', { id: 'superadmin:features_overview:platform-toggle-error' });
      });
  }, [platformStates, showNotification]);

  const togglePlanEntitlement = useCallback((moduleId: string, planTier: 'Starter' | 'Professional' | 'Enterprise') => {
    const fieldMap = { Starter: 'starterPlanAllowed', Professional: 'professionalPlanAllowed', Enterprise: 'enterprisePlanAllowed' } as const;
    const field = fieldMap[planTier];
    const previousStates = platformStates;
    const current = previousStates.find((s) => s.moduleId === moduleId);
    if (!current) return;
    const next = !current[field];
    setPlatformStates(previousStates.map((s) => (s.moduleId === moduleId ? { ...s, [field]: next } : s)));
    void updatePlatformToggle(moduleId, field, next)
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Operation failed');
        showNotification(`Plan entitlement for ${planTier} tier updated.`, 'info');
      })
      .catch((err) => {
        setPlatformStates(previousStates);
        toast.error(err instanceof Error ? err.message : 'Operation failed', { id: `superadmin:features_overview:plan-toggle-error:${planTier}` });
      });
  }, [platformStates, showNotification]);

  const overridesHook = useSuperadminFeaturesOverrides({ platformStates, selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, togglePlatformDefault, showNotification });
  const computedModules = useMemo(() => buildComputedFeatureModules(platformStates, overridesHook.overrides, selectedTenant?.planTier, selectedTenant?.id, selectedBranch?.id), [platformStates, selectedTenant, selectedBranch, overridesHook.overrides]);
  const filteredModules = useMemo(() => filterFeatureModules(computedModules, categoryFilter, searchQuery), [computedModules, categoryFilter, searchQuery]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([loadStatesAndTenants(), overridesHook.reloadOverrides()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [loadStatesAndTenants, overridesHook]);

  return {
    platformStates, overrides: overridesHook.overrides, selectedTenantId, selectedBranchId, selectedTenant, selectedBranch,
    categoryFilter, searchQuery, notification, isOverrideModalOpen, targetModule, computedModules, filteredModules,
    tenantsList, isRefreshing, loadError, refreshAll,
    setSelectedTenantId: useCallback((tId: string) => { setSelectedTenantId(tId); setSelectedBranchId('all'); }, []),
    setSelectedBranchId, setCategoryFilter, setSearchQuery, togglePlatformDefault, togglePlanEntitlement,
    toggleLibraryModule: overridesHook.toggleLibraryModule, resetModuleOverride: overridesHook.resetModuleOverride,
    enableAllForCurrentScope: overridesHook.enableAllForCurrentScope, disableAllForCurrentScope: overridesHook.disableAllForCurrentScope,
    resetAllForCurrentScope: overridesHook.resetAllForCurrentScope,
    saveOverride: useCallback((ovr: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>) => { overridesHook.saveOverride(ovr); setIsOverrideModalOpen(false); }, [overridesHook]),
    removeOverride: overridesHook.removeOverride,
    openOverrideModalForModule: (mod: ModuleDefinition) => { setTargetModule(mod); setIsOverrideModalOpen(true); },
    closeOverrideModal: () => setIsOverrideModalOpen(false),
  };
}
