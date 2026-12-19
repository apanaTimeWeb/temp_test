// RESPONSIBILITY: State orchestration for SuperAdmin Feature & Module Governance (<=150 lines).
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { fetchPlatformModuleStates, fetchFeatureTenants, updatePlatformToggle } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import { extractFeaturesArray } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';
import type { PlatformModuleState, ModuleDefinition, TenantModuleOverride, FeatureTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { buildComputedFeatureModules, filterFeatureModules } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_filter_utils';
import { useSuperadminFeaturesOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverrides';

const DEFAULT_STATES = (): PlatformModuleState[] => ALL_16_LIBRARY_MODULES.map((m) => ({
  moduleId: m.id, platformDefault: true, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true,
}));
const FIELD_MAP = { Starter: 'starterPlanAllowed', Professional: 'professionalPlanAllowed', Enterprise: 'enterprisePlanAllowed' } as const;

export function useSuperadminFeaturesOverviewState() {
  const [platformStates, setPlatformStates] = useState<PlatformModuleState[]>(DEFAULT_STATES);
  const [tenantsList, setTenantsList] = useState<FeatureTenantOption[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState('global');
  const [selectedBranchId, setSelectedBranchId] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [targetModule, setTargetModule] = useState<ModuleDefinition | null>(null);
  const notifyTimerRef = useRef<number | null>(null);
  const keysRef = useRef<Map<string, string>>(new Map());

  const loadStatesAndTenants = useCallback(async (ref?: { active: boolean }) => {
    setLoadError(null);
    const [statesRes, tenantsRes] = await Promise.allSettled([fetchPlatformModuleStates(), fetchFeatureTenants()]);
    if (ref && !ref.active) return;
    if (statesRes.status === 'fulfilled') {
      const res = statesRes.value;
      if (!res.success) {
        const err = new Error(res.message || 'Failed to load feature states');
        setLoadError(err);
        toast.error('Failed to load feature states', { id: 'superadmin:features_overview:load-states-error' });
      } else {
        const items = extractFeaturesArray<PlatformModuleState>(res);
        if (items && items.length > 0) {
          const byId = new Map(items.map((item) => [item.moduleId, item]));
          setPlatformStates(ALL_16_LIBRARY_MODULES.map((m) => byId.get(m.id) ?? {
            moduleId: m.id, platformDefault: true, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true,
          }));
        }
      }
    } else {
      const err = statesRes.reason instanceof Error ? statesRes.reason : new Error('Failed to load feature states');
      setLoadError(err);
      toast.error('Failed to load feature states', { id: 'superadmin:features_overview:load-states-error' });
    }
    if (tenantsRes.status === 'fulfilled') {
      const res = tenantsRes.value;
      if (!res.success) toast.error('Failed to load tenant directory', { id: 'superadmin:features_overview:load-tenants-error' });
      else if (Array.isArray(res.data)) setTenantsList(res.data);
    } else {
      const err = tenantsRes.reason instanceof Error ? tenantsRes.reason : new Error('Failed to load tenant directory');
      toast.error('Failed to load tenant directory', { id: 'superadmin:features_overview:load-tenants-error' });
    }
  }, []);

  useEffect(() => {
    const marker = { active: true };
    void loadStatesAndTenants(marker);
    return () => { marker.active = false; };
  }, [loadStatesAndTenants]);

  useEffect(() => () => { if (notifyTimerRef.current !== null) window.clearTimeout(notifyTimerRef.current); }, []);

  const showNotification = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setNotification({ message, type });
    if (notifyTimerRef.current !== null) window.clearTimeout(notifyTimerRef.current);
    notifyTimerRef.current = window.setTimeout(() => setNotification(null), 3500);
  }, []);

  const runToggle = useCallback((
    moduleId: string,
    field: 'platformDefault' | 'starterPlanAllowed' | 'professionalPlanAllowed' | 'enterprisePlanAllowed',
    msg: string,
    toastId: string,
  ) => {
    const prev = platformStates;
    const current = prev.find((s) => s.moduleId === moduleId);
    if (!current) return;
    const next = !current[field];
    const intent = `${field}:${moduleId}:${next}`;
    const key = keysRef.current.get(intent) ?? createIdempotencyKey();
    keysRef.current.set(intent, key);
    setPlatformStates(prev.map((s) => (s.moduleId === moduleId ? { ...s, [field]: next } : s)));
    void updatePlatformToggle(moduleId, field, next, key)
      .then((res) => { if (!res.success) throw new Error(res.message || 'Operation failed'); keysRef.current.delete(intent); showNotification(msg, 'info'); })
      .catch((err) => { setPlatformStates(prev); toast.error('Operation failed', { id: toastId }); });
  }, [platformStates, showNotification]);

  const togglePlatformDefault = useCallback((id: string) => runToggle(id, 'platformDefault', 'Platform default killswitch updated.', 'superadmin:features_overview:platform-toggle-error'), [runToggle]);
  const togglePlanEntitlement = useCallback((id: string, tier: 'Starter' | 'Professional' | 'Enterprise') => runToggle(id, FIELD_MAP[tier], `Plan entitlement for ${tier} tier updated.`, `superadmin:features_overview:plan-toggle-error:${tier}`), [runToggle]);

  const selectedTenant = useMemo(() => tenantsList.find((t) => t.id === selectedTenantId), [tenantsList, selectedTenantId]);
  const selectedBranch = useMemo(() => (!selectedTenant || selectedBranchId === 'all' ? undefined : (selectedTenant.branches ?? []).find((b) => b.id === selectedBranchId)), [selectedTenant, selectedBranchId]);
  const overridesHook = useSuperadminFeaturesOverrides({ platformStates, selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, togglePlatformDefault, showNotification });
  const computedModules = useMemo(() => buildComputedFeatureModules(platformStates, overridesHook.overrides, selectedTenant?.planTier, selectedTenant?.id, selectedBranch?.id), [platformStates, selectedTenant, selectedBranch, overridesHook.overrides]);
  const filteredModules = useMemo(() => filterFeatureModules(computedModules, categoryFilter, searchQuery), [computedModules, categoryFilter, searchQuery]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try { await Promise.all([loadStatesAndTenants(), overridesHook.reloadOverrides()]); } finally { setIsRefreshing(false); }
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
