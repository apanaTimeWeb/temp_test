'use client';
import {
ALL_BRANCHES_ID,
type AdminBranchItem,
} from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminBranchConstants';
import { fetchAdminNavigationBranches } from '@/app/frontend_admin/admin_navigation/navigation_shell/api/admin_navigation_shell.api';
import { readBrowserStorageItem,writeBrowserStorageItem } from '@/lib/browserStorage';
import { AdminBranchContext, type AdminBranchContextValue } from '@/app/frontend_admin/lib/adminBranchContext';
export type { AdminBranchContextValue } from '@/app/frontend_admin/lib/adminBranchContext';
import { QueryClientContext } from '@tanstack/react-query';
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'admin_selected_branch';
const LEGACY_TENANT_STATIC_PREFIXES = new Set(['admin_settings_profile', 'admin_settings_support', 'admin-settings-profile', 'admin-settings-support']);

function isTenantStaticQuery(queryKey: readonly unknown[]): boolean {
  const [first, second, third] = queryKey;
  if (first === 'admin' && second === 'settings' && (third === 'profile' || third === 'support')) return true;
  return LEGACY_TENANT_STATIC_PREFIXES.has(String(first ?? ''));
}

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

function mapBranchRows(data: unknown): AdminBranchItem[] {
  const rows: unknown[] = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? ((data as { items: unknown[] }).items)
      : [];
  return rows.map((raw, idx) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const st = String(r.status ?? 'ACTIVE').toUpperCase();
    return {
      id: String(r.id ?? ''),
      name: String(r.name ?? 'Branch'),
      code: String(r.code ?? ''),
      ...(typeof r.city === 'string' && r.city ? { city: r.city } : {}),
      status: st === 'INACTIVE' || st === 'SUSPENDED' || st === 'DEACTIVATED' || st === 'CLOSED' ? ('Suspended' as const) : ('Active' as const),
      isMain: Boolean(r.isMain ?? idx === 0),
    };
  }).filter((b) => Boolean(b.id));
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
  const queryClient = useContext(QueryClientContext);
  const [branches, setBranches] = useState<readonly AdminBranchItem[]>(() => initialBranches ?? []);
  const [selectedBranchId, setSelectedBranchIdState] = useState<string>(() => {
    if (defaultBranchId) return defaultBranchId;
    if (initialBranches) return resolveInitialBranch(initialBranches);
    return ALL_BRANCHES_ID;
  });
  const [branchesError, setBranchesError] = useState<string | null>(null);
  const [hasResolvedBranches, setHasResolvedBranches] = useState<boolean>(() => Boolean(initialBranches));
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const refreshBranches = useCallback(async () => {
    try {
      const res = await fetchAdminNavigationBranches();
      if (!mountedRef.current) return;
      if (!res.success || !res.data) {
        setBranchesError(res.message || 'Failed to load branches');
        return;
      }
      const mapped = mapBranchRows(res.data);
      setBranches(mapped);
      setBranchesError(null);
      if (!defaultBranchId) {
        const initial = resolveInitialBranch(mapped);
        setSelectedBranchIdState((prev) => (prev === initial ? prev : initial));
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setBranchesError(err instanceof Error ? err.message : 'Failed to load branches');
    } finally {
      if (mountedRef.current) setHasResolvedBranches(true);
    }
  }, [defaultBranchId]);

  useEffect(() => {
    if (initialBranches) return;
    void refreshBranches();
  }, [initialBranches, refreshBranches]);

  const setSelectedBranchId = useCallback((branchId: string) => {
    const branchChanged = branchId !== selectedBranchId;
    setSelectedBranchIdState(branchId);
    if (typeof window !== 'undefined') {
      try {
        try {
          writeBrowserStorageItem(STORAGE_KEY, branchId);
        } catch {
          // Storage disabled in restricted/incognito contexts; cookie/URL sync still applies
        }
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `${STORAGE_KEY}=${encodeURIComponent(branchId)}; path=/; max-age=31536000; SameSite=Lax${secure}`;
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
    if (branchChanged) {
      const predicate = (query: { queryKey: readonly unknown[] }) => !isTenantStaticQuery(query.queryKey);
      queryClient?.removeQueries({ type: 'inactive', predicate });
      void queryClient?.invalidateQueries({ predicate });
    }
  }, [queryClient, selectedBranchId]);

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
      branchesError,
      hasResolvedBranches,
      refreshBranches,
    }),
    [branches, selectedBranchId, selectedBranch, setSelectedBranchId, branchesError, hasResolvedBranches, refreshBranches],
  );

  return <AdminBranchContext.Provider value={contextValue}>{children}</AdminBranchContext.Provider>;
}

export function useAdminBranch(): AdminBranchContextValue {
  return useContext(AdminBranchContext);
}

