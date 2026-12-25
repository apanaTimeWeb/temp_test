'use client';
import { createContext, useContext } from 'react';

export interface AdminBranchItem {
  id: string;
  libraryId?: string;
  name: string;
  code: string;
  city?: string;
  status: 'Active' | 'Suspended';
  isMain?: boolean;
}

export interface AdminBranchContextValue {
  branches: readonly AdminBranchItem[];
  selectedBranchId: string;
  selectedBranch: AdminBranchItem | null;
  setSelectedBranchId: (id: string) => void;
  isAllBranches: boolean;
  branchesError?: string | null;
  hasResolvedBranches?: boolean;
  refreshBranches?: () => Promise<void>;
}

const DEFAULT_CONTEXT_VALUE: AdminBranchContextValue = {
  branches: [],
  selectedBranchId: 'all',
  selectedBranch: null,
  setSelectedBranchId: () => {},
  isAllBranches: true,
};

export const AdminBranchContext = createContext<AdminBranchContextValue>(DEFAULT_CONTEXT_VALUE);

export function useAdminBranch(): AdminBranchContextValue {
  return useContext(AdminBranchContext);
}
