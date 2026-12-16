// state/useSuperadminUsageOverviewStore.ts
// DATA FLOW: UI Controls -> useSuperadminUsageOverviewStore -> Filter & Pagination State -> Query Hooks
import { create } from 'zustand';
import type { QuotaSeverity } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';

interface SuperadminUsageOverviewState {
  search: string;
  planTier: string;
  severity: 'ALL' | QuotaSeverity;
  categoryTab: 'all' | 'branches' | 'storage' | 'communication' | 'system';
  page: number;
  pageSize: number;
  selectedLibraryId: string | null;
  isDetailDrawerOpen: boolean;

  setSearch: (search: string) => void;
  setPlanTier: (planTier: string) => void;
  setSeverity: (severity: 'ALL' | QuotaSeverity) => void;
  setCategoryTab: (tab: 'all' | 'branches' | 'storage' | 'communication' | 'system') => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  openDetailDrawer: (libraryId: string) => void;
  closeDetailDrawer: () => void;
  resetFilters: () => void;
}

export const useSuperadminUsageOverviewStore = create<SuperadminUsageOverviewState>((set) => ({
  search: '',
  planTier: 'ALL',
  severity: 'ALL',
  categoryTab: 'all',
  page: 0,
  pageSize: 10,
  selectedLibraryId: null,
  isDetailDrawerOpen: false,

  setSearch: (search) => set({ search, page: 0 }),
  setPlanTier: (planTier) => set({ planTier, page: 0 }),
  setSeverity: (severity) => set({ severity, page: 0 }),
  setCategoryTab: (categoryTab) => set({ categoryTab }),
  setPage: (page) => set({ page }),
  setPageSize: (pageSize) => set({ pageSize, page: 0 }),
  openDetailDrawer: (libraryId) => set({ selectedLibraryId: libraryId, isDetailDrawerOpen: true }),
  closeDetailDrawer: () => set({ selectedLibraryId: null, isDetailDrawerOpen: false }),
  resetFilters: () => set({ search: '', planTier: 'ALL', severity: 'ALL', categoryTab: 'all', page: 0 }),
}));
