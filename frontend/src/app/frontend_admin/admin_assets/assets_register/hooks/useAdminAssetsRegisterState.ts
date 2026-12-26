// hooks/useAdminAssetsRegisterState.ts
'use client';
import {
  fetchAdminAssets,
  fetchAdminAssetsKpis,
} from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.api';
import {
  adminAssetsRegisterQueryKeys,
  buildAssetsRegisterScopeKey,
} from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.query_keys';
import { ADMIN_ASSET_CATEGORIES } from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import type { AdminAssetRecord, AdminAssetsRegisterFilterParams } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { isExpiringSoon } from '@/app/frontend_admin/admin_assets/assets_register/utils/AdminAssetsRegisterFormatters';
import { resolveAdminAssetsRegisterErrorMessage } from '@/app/frontend_admin/admin_assets/assets_register/utils/resolveAdminAssetsRegisterErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

export type AssetTabFilter = 'ALL' | 'WARRANTY_ALERT' | 'ACTIVE_AMC' | 'NEEDS_SERVICE';
const VALID_TABS = new Set<AssetTabFilter>(['ALL', 'WARRANTY_ALERT', 'ACTIVE_AMC', 'NEEDS_SERVICE']);
type AssetCategoryFilter = NonNullable<AdminAssetsRegisterFilterParams['category']>;
const VALID_CATEGORIES = new Set<string>(ADMIN_ASSET_CATEGORIES);

export function useAdminAssetsRegisterState(initialRecords?: AdminAssetRecord[]) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? null;
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(() => ({ role, libraryId, branchId: branchId ?? null, userId }), [role, libraryId, branchId, userId]);
  const scopeKey = buildAssetsRegisterScopeKey(scope);
  const prevListScopeRef = useRef(scopeKey);
  const prevKpisScopeRef = useRef(scopeKey);
  const listScopeChanged = prevListScopeRef.current !== scopeKey;
  const kpisScopeChanged = prevKpisScopeRef.current !== scopeKey;
  useEffect(() => {
    prevListScopeRef.current = scopeKey;
    prevKpisScopeRef.current = scopeKey;
  }, [scopeKey]);

  const rawTab = searchParams.get('tab') as AssetTabFilter | null;
  const rawCat = searchParams.get('category');
  const [tabFilter, setTabFilter] = useState<AssetTabFilter>(rawTab && VALID_TABS.has(rawTab) ? rawTab : 'ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>(rawCat && VALID_CATEGORIES.has(rawCat) ? rawCat : 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(searchQuery);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeAmcAsset, setActiveAmcAsset] = useState<AdminAssetRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (tabFilter !== 'ALL') next.set('tab', tabFilter); else next.delete('tab');
    if (categoryFilter !== 'ALL') next.set('category', categoryFilter); else next.delete('category');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    const nextStr = next.toString();
    if (nextStr !== searchParams.toString()) {
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [tabFilter, categoryFilter, debouncedSearch, pathname, router, searchParams]);

  const listQuery = useQuery({
    queryKey: adminAssetsRegisterQueryKeys.list(scope, { tab: tabFilter, category: categoryFilter, search: debouncedSearch }),
    queryFn: () => fetchAdminAssets({
      branchId,
      category: VALID_CATEGORIES.has(categoryFilter) ? (categoryFilter as AssetCategoryFilter) : undefined,
      amcStatus: tabFilter === 'ACTIVE_AMC' ? 'ACTIVE_AMC' : undefined,
      search: debouncedSearch.trim() || undefined,
      limit: 100,
    }),
    initialData: initialRecords,
    enabled: initialRecords === undefined,
    placeholderData: (previousData) => (listScopeChanged ? undefined : previousData),
  });

  const kpisQuery = useQuery({
    queryKey: adminAssetsRegisterQueryKeys.kpis(scope),
    queryFn: () => fetchAdminAssetsKpis(branchId),
    enabled: initialRecords === undefined,
    placeholderData: (previousData) => (kpisScopeChanged ? undefined : previousData),
  });

  const records = useMemo(() => listQuery.data ?? initialRecords ?? [], [listQuery.data, initialRecords]);

  const availableBranches = useMemo(() => {
    const map = new Map<string, string>();
    records.forEach((r) => map.set(r.branchId, r.branchName));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [records]);

  const filteredRecords = useMemo(() => records.filter((r) => {
    if (tabFilter === 'WARRANTY_ALERT' && !isExpiringSoon(r.warrantyExpiryDate)) return false;
    if (tabFilter === 'ACTIVE_AMC' && r.amcStatus !== 'ACTIVE_AMC') return false;
    if (tabFilter === 'NEEDS_SERVICE' && r.status !== 'MAINTENANCE_REQUIRED' && r.status !== 'UNDER_REPAIR') return false;
    if (branchFilter !== 'ALL' && r.branchId.toLowerCase() !== branchFilter.toLowerCase() && r.branchName.trim().toLowerCase() !== branchFilter.trim().toLowerCase()) return false;
    if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase().trim();
      if (!r.name.toLowerCase().includes(q) && !r.assetCode.toLowerCase().includes(q) && !r.vendorName.toLowerCase().includes(q) && !(r.serialNumber?.toLowerCase().includes(q) ?? false)) return false;
    }
    return true;
  }), [records, tabFilter, branchFilter, categoryFilter, debouncedSearch]);

  const combinedError = listQuery.error ?? kpisQuery.error;
  const hasError = listQuery.isError || (initialRecords === undefined && kpisQuery.isError);
  const errorMessage = hasError
    ? resolveAdminAssetsRegisterErrorMessage(combinedError, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('LOAD_FAILED') })
    : '';

  return {
    records, kpis: initialRecords === undefined ? kpisQuery.data ?? null : null,
    isLoading: initialRecords === undefined ? listQuery.isLoading : false,
    isFetching: listQuery.isFetching || kpisQuery.isFetching, isError: hasError, errorMessage,
    refetch: () => Promise.all([listQuery.refetch(), kpisQuery.refetch()]), filteredRecords,
    tabFilter, setTabFilter, branchFilter, setBranchFilter, categoryFilter, setCategoryFilter,
    searchQuery, setSearchQuery, availableBranches,
    isAddModalOpen, setIsAddModalOpen, activeAmcAsset, setActiveAmcAsset,
  };
}
