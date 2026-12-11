'use client';
import {
ALL_BRANCHES_ID,
DEFAULT_ADMIN_BRANCHES,
type AdminBranchItem,
} from '@/app/frontend_admin/application_infrastructure/application_infrastructure_constants/AdminBranchConstants';
import { fetchAdminSettingsBranchesEnvelope } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api';
import { readBrowserStorageItem,writeBrowserStorageItem } from '@/lib/browserStorage';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { createContext,useContext,useEffect,useMemo,useState,type ReactNode } from 'react';

export interface AdminBranchContextValue {
  branches: readonly AdminBranchItem[];
  selectedBranchId: string;
  selectedBranch: AdminBranchItem | null;
  setSelectedBranchId: (id: string) => void;
  isAllBranches: boolean;
}

const STORAGE_KEY = 'admin_selected_branch';

const DEFAULT_CONTEXT_VALUE: AdminBranchContextValue = {
  branches: [],
  selectedBranchId: ALL_BRANCHES_ID,
  selectedBranch: null,
  setSelectedBranchId: () => {},
  isAllBranches: true,
};

const AdminBranchContext = createContext<AdminBranchContextValue>(DEFAULT_CONTEXT_VALUE);

function resolveInitialBranch(availableBranches: readonly AdminBranchItem[]): string {
  if (typeof window === 'undefined') return ALL_BRANCHES_ID;
  try {
    const urlParam = new URLSearchParams(window.location.search).get('branch');
    if (urlParam) {
      if (urlParam === ALL_BRANCHES_ID || availableBranches.some((b) => b.id === urlParam)) {
        return urlParam;
      }
    }
    const storedResult = readBrowserStorageItem(STORAGE_KEY);
    if (storedResult.available && storedResult.value && (storedResult.value === ALL_BRANCHES_ID || availableBranches.some((b) => b.id === storedResult.value))) {
      return storedResult.value;
    }
    const cookieMatch = document.cookie.match(new RegExp('(^| )' + STORAGE_KEY + '=([^;]+)'));
    if (cookieMatch && cookieMatch[2]) {
      const cookieVal = decodeURIComponent(cookieMatch[2]);
      if (cookieVal === ALL_BRANCHES_ID || availableBranches.some((b) => b.id === cookieVal)) {
        return cookieVal;
      }
    }
  } catch {
    // Graceful fallback when storage/URL is inaccessible
  }
  return ALL_BRANCHES_ID;
}

export function AdminBranchProvider({
  children,
  initialBranches,
  defaultBranchId,
}: {
  children: ReactNode;
  initialBranches?: readonly AdminBranchItem[];
  defaultBranchId?: string;
}) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [branches, setBranches] = useState<readonly AdminBranchItem[]>(() =>
    initialBranches ?? (isDemoMode ? DEFAULT_ADMIN_BRANCHES : []),
  );
  const [selectedBranchId, setSelectedBranchIdState] = useState<string>(() => defaultBranchId ?? ALL_BRANCHES_ID);

  useEffect(() => {
    if (isDemoMode || initialBranches) return;
    let active = true;
    void fetchAdminSettingsBranchesEnvelope()
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const rows = Array.isArray(res.data)
          ? res.data
          : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const mapped: AdminBranchItem[] = rows.map((raw, idx) => {
          const r = raw as Record<string, unknown>;
          const st = String(r.status ?? 'ACTIVE').toUpperCase();
          return {
            id: String(r.id ?? ''),
            name: String(r.name ?? 'Branch'),
            code: String(r.code ?? ''),
            ...(typeof r.city === 'string' && r.city ? { city: r.city } : {}),
            status: st === 'INACTIVE' || st === 'SUSPENDED' ? ('Suspended' as const) : ('Active' as const),
            isMain: Boolean(r.isMain ?? idx === 0),
          };
        }).filter((b) => Boolean(b.id));
        setBranches(mapped);
        if (!defaultBranchId) {
          const initial = resolveInitialBranch(mapped);
          if (initial && initial !== ALL_BRANCHES_ID) {
            setSelectedBranchIdState(initial);
          }
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [defaultBranchId, initialBranches, isDemoMode]);

  useEffect(() => {
    if (!defaultBranchId && (isDemoMode || initialBranches)) {
      const initial = resolveInitialBranch(branches);
      if (initial && initial !== ALL_BRANCHES_ID) {
        setSelectedBranchIdState(initial);
      }
    }
  }, [branches, defaultBranchId, initialBranches, isDemoMode]);

  const setSelectedBranchId = (branchId: string) => {
    setSelectedBranchIdState(branchId);
    if (typeof window !== 'undefined') {
      try {
        try {
          writeBrowserStorageItem(STORAGE_KEY, branchId);
        } catch {
          // Storage disabled in restricted/incognito contexts; cookie/URL sync still applies
        }
        document.cookie = `${STORAGE_KEY}=${encodeURIComponent(branchId)}; path=/; max-age=31536000; SameSite=Lax`;
        const url = new URL(window.location.href);
        if (branchId === ALL_BRANCHES_ID) {
          url.searchParams.delete('branch');
        } else {
          url.searchParams.set('branch', branchId);
        }
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Fallback for isolated test environments
      }
    }
  };

  const selectedBranch = useMemo(() => {
    if (selectedBranchId === ALL_BRANCHES_ID) return null;
    return branches.find((b) => b.id === selectedBranchId) ?? null;
  }, [selectedBranchId, branches]);

  const contextValue = useMemo<AdminBranchContextValue>(
    () => ({
      branches,
      selectedBranchId,
      selectedBranch,
      setSelectedBranchId,
      isAllBranches: selectedBranchId === ALL_BRANCHES_ID,
    }),
    [branches, selectedBranchId, selectedBranch],
  );

  return <AdminBranchContext.Provider value={contextValue}>{children}</AdminBranchContext.Provider>;
}

export function useAdminBranch(): AdminBranchContextValue {
  return useContext(AdminBranchContext);
}

