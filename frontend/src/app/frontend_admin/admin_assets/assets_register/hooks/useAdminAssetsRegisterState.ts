// hooks/useAdminAssetsRegisterState.ts
'use client';
import {
  fetchAdminAssets,
  fetchAdminAssetsKpis,
} from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.api';
import { adminAssetsRegisterQueryKeys } from '@/app/frontend_admin/admin_assets/assets_register/api/admin_assets_register.query_keys';
import { ADMIN_ASSET_CATEGORIES } from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import type { AdminAssetRecord, AdminAssetsRegisterFilterParams } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { isExpiringSoon } from '@/app/frontend_admin/admin_assets/assets_register/utils/AdminAssetsRegisterFormatters';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

export type AssetTabFilter = 'ALL' | 'WARRANTY_ALERT' | 'ACTIVE_AMC' | 'NEEDS_SERVICE';
const VALID_TABS = new Set<AssetTabFilter>(['ALL', 'WARRANTY_ALERT', 'ACTIVE_AMC', 'NEEDS_SERVICE']);

type AssetCategoryFilter = NonNullable<AdminAssetsRegisterFilterParams['category']>;
const VALID_CATEGORIES = new Set<string>(ADMIN_ASSET_CATEGORIES);

export function useAdminAssetsRegisterState(
  initialRecords?: AdminAssetRecord[]
) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);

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
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [tabFilter, categoryFilter, debouncedSearch, pathname, router, searchParams]);

  const query = useQuery({
    queryKey: adminAssetsRegisterQueryKeys.list(scope, {
      tab: tabFilter,
      category: categoryFilter,
      search: debouncedSearch,
    }),
    queryFn: () =>
      fetchAdminAssets({
        branchId,
        category: VALID_CATEGORIES.has(categoryFilter) ? (categoryFilter as AssetCategoryFilter) : undefined,
        amcStatus: tabFilter === 'ACTIVE_AMC' ? 'ACTIVE_AMC' : undefined,
        search: debouncedSearch.trim() || undefined,
        limit: 100,
      }),
    initialData: initialRecords,
    enabled: initialRecords === undefined,
    placeholderData: keepPreviousData,
  });

  const kpisQuery = useQuery({
    queryKey: adminAssetsRegisterQueryKeys.kpis(scope),
    queryFn: () => fetchAdminAssetsKpis(),
    enabled: initialRecords === undefined,
    placeholderData: keepPreviousData,
  });

  const records = useMemo(() => query.data ?? initialRecords ?? [], [query.data, initialRecords]);

  const availableBranches = useMemo(() => {
    const map = new Map<string, string>();
    records.forEach((r) => map.set(r.branchId, r.branchName));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (tabFilter === 'WARRANTY_ALERT' && !isExpiringSoon(r.warrantyExpiryDate)) return false;
      if (tabFilter === 'ACTIVE_AMC' && r.amcStatus !== 'ACTIVE_AMC') return false;
      if (tabFilter === 'NEEDS_SERVICE' && r.status !== 'MAINTENANCE_REQUIRED' && r.status !== 'UNDER_REPAIR') return false;

      if (
        branchFilter !== 'ALL' &&
        r.branchId.toLowerCase() !== branchFilter.toLowerCase() &&
        !r.branchName.toLowerCase().includes(branchFilter.toLowerCase())
      ) return false;

      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;

      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase().trim();
        const matchesName = r.name.toLowerCase().includes(q);
        const matchesCode = r.assetCode.toLowerCase().includes(q);
        const matchesVendor = r.vendorName.toLowerCase().includes(q);
        const matchesSerial = r.serialNumber?.toLowerCase().includes(q) ?? false;
        if (!matchesName && !matchesCode && !matchesVendor && !matchesSerial) return false;
      }

      return true;
    });
  }, [records, tabFilter, branchFilter, categoryFilter, debouncedSearch]);

  return {
    records,
    kpis: initialRecords === undefined ? kpisQuery.data ?? null : null,
    isLoading: initialRecords === undefined ? query.isLoading : false,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof ApiResponseError ? query.error.message : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    filteredRecords,
    tabFilter,
    setTabFilter,
    branchFilter,
    setBranchFilter,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    availableBranches,
    isAddModalOpen,
    setIsAddModalOpen,
    activeAmcAsset,
    setActiveAmcAsset,
  };
}
