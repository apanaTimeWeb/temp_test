// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/state/useSuperadminDataArchiveRetentionStore.ts
/**
 * @file useSuperadminDataArchiveRetentionStore.ts
 * @description Module-scoped Zustand store for Data Archive & Retention Management.
 */

import { create } from 'zustand';
import type { RetentionRuleRecord } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';

interface ArchiveRetentionState {
  selectedRule: RetentionRuleRecord | null;
  ruleModalMode: 'create' | 'edit';
  isRuleModalOpen: boolean;
  filterEntityType: string;
  filterTier: string;

  openCreateRuleModal: () => void;
  openRuleModal: (rule: RetentionRuleRecord) => void;
  closeRuleModal: () => void;
  setFilterEntityType: (type: string) => void;
  setFilterTier: (tier: string) => void;
  resetFilters: () => void;
}

export const useSuperadminDataArchiveRetentionStore = create<ArchiveRetentionState>((set) => ({
  selectedRule: null,
  ruleModalMode: 'edit',
  isRuleModalOpen: false,
  filterEntityType: 'ALL',
  filterTier: 'ALL',

  openCreateRuleModal: () => set({ selectedRule: null, ruleModalMode: 'create', isRuleModalOpen: true }),
  openRuleModal: (rule) => set({ selectedRule: rule, ruleModalMode: 'edit', isRuleModalOpen: true }),
  closeRuleModal: () => set({ selectedRule: null, isRuleModalOpen: false }),
  setFilterEntityType: (type) => set({ filterEntityType: type }),
  setFilterTier: (tier) => set({ filterTier: tier }),
  resetFilters: () => set({ filterEntityType: 'ALL', filterTier: 'ALL' }),
}));
