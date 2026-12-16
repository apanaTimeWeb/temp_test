// RESPONSIBILITY: Own module-local state or interaction logic for libraries overview; enforces live API persistence & clean normalization.
// FLOW: Feature component -> superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview.ts -> typed API calls -> returned state and actions.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchLibrariesDirectory,
  createLibraryDirectoryEntry,
  createLibraryAdminAccount,
  startLibraryImpersonation,
  updateLibraryDirectoryEntry,
  updateLibraryStatus,
  updateLibrarySettings,
  deleteLibraryDirectoryEntry,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

function normalizeDirectoryRow(raw: Record<string, unknown>): SuperadminLibrariesLibrary {
  const upperStatus = String(raw.status ?? '').trim().toUpperCase();
  const status: SuperadminLibrariesLibrary['status'] =
    upperStatus === 'ACTIVE' || upperStatus === 'TRIAL' ? 'Active' : 'Maintenance';
  const rawPlan = raw.plan;
  const rawPlanStr = (
    rawPlan && typeof rawPlan === 'object'
      ? String((rawPlan as { tier?: unknown; name?: unknown }).tier ?? (rawPlan as { name?: unknown }).name ?? 'Starter')
      : String(rawPlan ?? 'Starter')
  ).toUpperCase();
  const plan: SuperadminLibrariesLibrary['plan'] = rawPlanStr.includes('ENTERPRISE')
    ? 'Enterprise'
    : rawPlanStr.includes('PRO')
      ? 'Pro'
      : 'Starter';
  return {
    ...(raw as unknown as SuperadminLibrariesLibrary),
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    location: String(raw.location ?? raw.city ?? ''),
    owner: String(raw.owner ?? raw.code ?? '—'),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    gstNumber: String(raw.gstNumber ?? 'N/A'),
    plan,
    status,
    branches: Number(raw.branches ?? 0),
    students: Number(raw.students ?? 0),
    revenue: Number(raw.revenue ?? 0),
    joinedAt: String(raw.joinedAt ?? ''),
    nextRenewal: String(raw.nextRenewal ?? ''),
  };
}

export function useSuperadminLibrariesOverview() {
  const [libraries, setLibraries] = useState<SuperadminLibrariesLibrary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLibrariesDirectory({ limit: 100 });
      if (!res.success) {
        throw new Error(res.message || 'Failed to load libraries');
      }
      const items = extractSuperadminArray(res);
      if (items) {
        setLibraries(items.map((row) => normalizeDirectoryRow((row ?? {}) as Record<string, unknown>)));
        return;
      }
      setLibraries([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load libraries');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const createLibrary = useCallback(async (input: { code: string; name: string; city: string }) => {
    const cleanCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
    const cleanName = input.name.trim().slice(0, 120);
    const cleanCity = input.city.trim().slice(0, 120);
    if (!cleanCode) throw new Error('Library code is required');
    if (cleanName.length < 2) throw new Error('Library name must be at least 2 characters');
    if (cleanCity.length < 2) throw new Error('City / location must be at least 2 characters');
    const payload = {
      code: cleanCode,
      name: cleanName,
      city: cleanCity,
    };
    const res = await createLibraryDirectoryEntry(payload, createIdempotencyKey());
    if (!res.success) {
      throw new Error(res.message || 'Failed to create library');
    }
    await refetch();
    return res;
  }, [refetch]);

  const updateLibrary = useCallback(async (id: string, updates: Partial<SuperadminLibrariesLibrary>) => {
    const library = libraries.find((candidate) => candidate.id === id);
    if (!library) {
      throw new Error('Library not found.');
    }
    const revision = typeof (library as unknown as { revision?: unknown }).revision === 'number'
      ? (library as unknown as { revision: number }).revision
      : 0;
    if (updates.adminPanelEnabled !== undefined || updates.managerModules !== undefined) {
      const settingsPayload: Record<string, unknown> = {
        ...(updates.adminPanelEnabled !== undefined ? { adminPanelEnabled: Boolean(updates.adminPanelEnabled) } : {}),
        ...(updates.managerModules !== undefined ? { managerModules: updates.managerModules } : {}),
      };
      const res = await updateLibrarySettings(id, settingsPayload, createIdempotencyKey(), revision);
      if (!res.success) throw new Error(res.message || 'Failed to update library settings');
    } else {
      const rawCode = String((updates as Record<string, unknown>).code ?? (library as unknown as Record<string, unknown>).code ?? '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      const cleanCity = String((updates as Record<string, unknown>).city ?? (library as unknown as Record<string, unknown>).city ?? library.location ?? '').trim();
      if (!rawCode) throw new Error('Library code is required');
      if (cleanCity.length < 2) throw new Error('City / location is required');
      const draftPayload = {
        code: rawCode,
        name: String(updates.name ?? library.name).trim(),
        city: cleanCity,
      };
      const res = await updateLibraryDirectoryEntry(id, draftPayload, createIdempotencyKey(), revision);
      if (!res.success) throw new Error(res.message || 'Failed to update library');
    }
    await refetch();
  }, [libraries, refetch]);

  const toggleStatus = useCallback(async (id: string) => {
    const library = libraries.find((candidate) => candidate.id === id);
    if (!library) throw new Error('Library not found.');
    const revision = typeof (library as unknown as { revision?: unknown }).revision === 'number'
      ? (library as unknown as { revision: number }).revision
      : 0;
    const nextStatus = String(library.status ?? '').toUpperCase() === 'ACTIVE' ? 'Maintenance' : 'Active';
    const res = await updateLibraryStatus(id, { status: nextStatus }, createIdempotencyKey(), revision);
    if (!res.success) throw new Error(res.message || 'Failed to update library status');
    await refetch();
  }, [libraries, refetch]);

  const provisionMainAdmin = useCallback(async (
    libraryId: string,
    adminAccount: { name: string; username: string; email: string; phone?: string; password?: string },
  ) => {
    const res = await createLibraryAdminAccount(libraryId, adminAccount, createIdempotencyKey());
    if (!res.success) {
      throw new Error(res.message || 'Failed to provision admin user');
    }
    await refetch();
    return res;
  }, [refetch]);

  const impersonateLibrary = useCallback(async (
    libraryId: string,
    payload: { reason: string; ticketRef?: string },
  ) => {
    const res = await startLibraryImpersonation(libraryId, payload, createIdempotencyKey());
    if (!res.success) {
      throw new Error(res.message || 'Failed to authorize impersonation session');
    }
    return res;
  }, []);

  const deleteLibrary = useCallback(async (id: string) => {
    const library = libraries.find((candidate) => candidate.id === id);
    const revision = library && typeof (library as unknown as { revision?: unknown }).revision === 'number'
      ? (library as unknown as { revision: number }).revision
      : undefined;
    const res = await deleteLibraryDirectoryEntry(id, createIdempotencyKey(), revision);
    if (!res.success) {
      throw new Error(res.message || 'Failed to delete library');
    }
    await refetch();
    return res;
  }, [libraries, refetch]);

  return { libraries, loading, error, createLibrary, provisionMainAdmin, impersonateLibrary, updateLibrary, toggleStatus, deleteLibrary, refetch };
}
