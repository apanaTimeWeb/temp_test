// RESPONSIBILITY: State orchestration for SuperAdmin Feature & Module Governance (<=150 lines).
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { fetchPlatformModuleStates, fetchFeatureTenants, updatePlatformToggle } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import { extractFeaturesArray } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';
import type { FeaturePortalScope, FeatureTenantOption, ModuleDefinition, PlanTier, PlatformModuleState, TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { ADMIN_PORTAL_MODULES, ALL_PORTAL_SUBMODULES, MANAGER_PORTAL_MODULES, defaultStateForModule } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';
import { buildComputedFeatureModules, filterFeatureModules } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_filter_utils';
import { useSuperadminFeaturesOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverrides';

const ALL_CATALOG_MODULES: readonly ModuleDefinition[] = [...ALL_16_LIBRARY_MODULES, ...ALL_PORTAL_SUBMODULES];
const DEFAULT_STATES = (): PlatformModuleState[] => ALL_CATALOG_MODULES.map(defaultStateForModule);
const FIELD_MAP = { Starter: 'starterPlanAllowed', Professional: 'professionalPlanAllowed', Enterprise: 'enterprisePlanAllowed', Custom: 'customPlanAllowed' } as const;

export function useSuperadminFeaturesOverviewState() {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  const tRef = useRef(t);
  tRef.current = t;
  const [platformStates, setPlatformStates] = useState<PlatformModuleState[]>(DEFAULT_STATES);
  const [tenantsList, setTenantsList] = useState<FeatureTenantOption[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [portalTab, setPortalTab] = useState<FeaturePortalScope>('BOTH');
  const [selectedTenantId, setSelectedTenantId] = useState('global');
  const [selectedBranchId, setSelectedBranchId] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState<'all' | PlanTier>('all');
  const [planStateFilter, setPlanStateFilter] = useState<'all' | 'on' | 'off'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [targetModule, setTargetModule] = useState<ModuleDefinition | null>(null);
  const notifyTimerRef = useRef<number | null>(null);
  const keysRef = useRef<Map<string, string>>(new Map());

  const loadStatesAndTenants = useCallback(async (ref?: { active: boolean }) => {
    setLoadError(null);
    const [statesRes, tenantsRes] = await Promise.allSettled([fetchPlatformModuleStates({ includeCatalog: true }), fetchFeatureTenants()]);
    if (ref && !ref.active) return;
    if (statesRes.status === 'fulfilled') {
      const res = statesRes.value;
      if (!res.success) {
        setLoadError(new Error(tRef.current('toast_load_states_err')));
        toast.error(tRef.current('toast_load_states_err'), { id: 'superadmin:features_overview:load-states-error' });
      } else {
        const items = extractFeaturesArray<PlatformModuleState>(res);
        if (items && items.length > 0) {
          const byId = new Map(items.map((item) => [item.moduleId, item]));
          setPlatformStates(ALL_CATALOG_MODULES.map((m) => byId.get(m.id) ?? defaultStateForModule(m)));
        }
      }
    } else {
      setLoadError(new Error(tRef.current('toast_load_states_err')));
      toast.error(tRef.current('toast_load_states_err'), { id: 'superadmin:features_overview:load-states-error' });
    }
    if (tenantsRes.status === 'fulfilled') {
      const res = tenantsRes.value;
      if (!res.success) toast.error(tRef.current('toast_load_tenants_err'), { id: 'superadmin:features_overview:load-tenants-error' });
      else if (Array.isArray(res.data)) setTenantsList(res.data);
    } else {
      toast.error(tRef.current('toast_load_tenants_err'), { id: 'superadmin:features_overview:load-tenants-error' });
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

  const runToggle = useCallback((moduleId: string, field: 'platformDefault' | 'starterPlanAllowed' | 'professionalPlanAllowed' | 'enterprisePlanAllowed' | 'customPlanAllowed', msg: string, toastId: string) => {
    const prev = platformStates;
    const current = prev.find((s) => s.moduleId === moduleId);
    if (!current) return;
    const next = !current[field];
    const modDef = ALL_CATALOG_MODULES.find((m) => m.id === moduleId);
    if (modDef?.isCore && !next) { toast.error(t('core_module_locked_tooltip'), { id: 'superadmin:features_overview:core-locked' }); return; }
    const intent = `${field}:${moduleId}:${next}`;
    const key = keysRef.current.get(intent) ?? createIdempotencyKey();
    keysRef.current.set(intent, key);
    setPlatformStates(prev.map((s) => (s.moduleId === moduleId ? { ...s, [field]: next, isPersisted: true } : s)));
    void updatePlatformToggle(moduleId, field, next, key)
      .then(({ success, message: safeFailure }) => { if (!success) throw new Error(safeFailure ?? t('toast_op_failed')); keysRef.current.delete(intent); showNotification(msg, 'info'); })
      .catch((err) => { setPlatformStates(prev); toast.error(err instanceof Error && err.message ? err.message : t('toast_op_failed'), { id: toastId }); });
  }, [platformStates, showNotification, t]);

  const togglePlatformDefault = useCallback((id: string) => runToggle(id, 'platformDefault', 'Platform default killswitch updated.', 'superadmin:features_overview:platform-toggle-error'), [runToggle]);
  const togglePlanEntitlement = useCallback((id: string, tier: PlanTier) => runToggle(id, FIELD_MAP[tier], `Plan entitlement for ${tier} tier updated.`, `superadmin:features_overview:plan-toggle-error:${tier}`), [runToggle]);

  const activeCatalog = useMemo(() => (portalTab === 'ADMIN' ? ADMIN_PORTAL_MODULES : portalTab === 'MANAGER' ? MANAGER_PORTAL_MODULES : ALL_16_LIBRARY_MODULES), [portalTab]);
  const selectedTenant = useMemo(() => tenantsList.find((t) => t.id === selectedTenantId), [tenantsList, selectedTenantId]);
  const selectedBranch = useMemo(() => (!selectedTenant || selectedBranchId === 'all' ? undefined : (selectedTenant.branches ?? []).find((b) => b.id === selectedBranchId)), [selectedTenant, selectedBranchId]);
  const overridesHook = useSuperadminFeaturesOverrides({ platformStates, selectedTenant, selectedTenantId, selectedBranch, selectedBranchId, activeCatalog, portalTab, togglePlatformDefault, showNotification });
  const computedModules = useMemo(() => buildComputedFeatureModules(platformStates, overridesHook.overrides, selectedTenant?.planTier, selectedTenant?.id, selectedBranch?.id, activeCatalog), [platformStates, selectedTenant, selectedBranch, overridesHook.overrides, activeCatalog]);
  const filteredModules = useMemo(() => filterFeatureModules(computedModules, categoryFilter, searchQuery, planFilter, planStateFilter), [computedModules, categoryFilter, searchQuery, planFilter, planStateFilter]);

  const setGlobalAll = useCallback(async (enabled: boolean) => {
    const targets = activeCatalog.filter((m) => !m.isCore);
    if (targets.length === 0) return;
    setIsRefreshing(true);
    try {
      const results = await Promise.allSettled(targets.map((m) => updatePlatformToggle(m.id, 'platformDefault', enabled, createIdempotencyKey())));
      const ok = results.filter((r) => r.status === 'fulfilled' && r.value.success).length;
      await loadStatesAndTenants();
      showNotification(`${ok}/${targets.length} modules ${enabled ? 'enabled' : 'disabled'} globally.`, 'success');
    } finally { setIsRefreshing(false); }
  }, [activeCatalog, loadStatesAndTenants, showNotification]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try { await Promise.all([loadStatesAndTenants(), overridesHook.reloadOverrides()]); } finally { setIsRefreshing(false); }
  }, [loadStatesAndTenants, overridesHook]);

  return {
    platformStates, overrides: overridesHook.overrides, portalTab, setPortalTab,
    bundleCount: ALL_16_LIBRARY_MODULES.length, adminCount: ADMIN_PORTAL_MODULES.length, managerCount: MANAGER_PORTAL_MODULES.length,
    totalCatalogCount: ALL_CATALOG_MODULES.length,
    selectedTenantId, selectedBranchId, selectedTenant, selectedBranch,
    categoryFilter, planFilter, planStateFilter, searchQuery, notification, isOverrideModalOpen, targetModule, computedModules, filteredModules,
    tenantsList, isRefreshing, loadError, refreshAll,
    setSelectedTenantId: useCallback((tId: string) => { setSelectedTenantId(tId); setSelectedBranchId('all'); }, []),
    setSelectedBranchId, setCategoryFilter, setPlanFilter, setPlanStateFilter, setSearchQuery, togglePlatformDefault, togglePlanEntitlement,
    setGlobalAll,
    toggleLibraryModule: overridesHook.toggleLibraryModule, resetModuleOverride: overridesHook.resetModuleOverride,
    clearOverridesByIds: overridesHook.clearOverridesByIds,
    enableAllForCurrentScope: overridesHook.enableAllForCurrentScope, disableAllForCurrentScope: overridesHook.disableAllForCurrentScope,
    resetAllForCurrentScope: overridesHook.resetAllForCurrentScope,
    saveOverride: useCallback(async (ovr: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>) => {
      const outcome = await overridesHook.saveOverride(ovr);
      if (outcome.ok) setIsOverrideModalOpen(false);
      return outcome;
    }, [overridesHook]),
    removeOverride: overridesHook.removeOverride,
    openOverrideModalForModule: (mod: ModuleDefinition) => { if (mod.isCore) return; setTargetModule(mod); setIsOverrideModalOpen(true); },
    closeOverrideModal: () => setIsOverrideModalOpen(false),
  };
}
