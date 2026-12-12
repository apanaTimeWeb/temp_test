// RESPONSIBILITY: Own module-local state or interaction logic for libraries overview; it does not imply persistence beyond verified contracts.
// FLOW: Feature component -> superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview.ts -> local state/typed dependencies -> returned state and actions.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchLibrariesDirectory,
  createLibraryDirectoryEntry,
  updateLibraryDirectoryEntry,
  updateLibraryStatus,
  updateLibrarySettings,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_INITIAL_FIXTURES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/mocks/fixtures/SuperadminLibrariesOverviewMockFixtures';

export function useSuperadminLibrariesOverview() {
  const [libraries, setLibraries] = useState<SuperadminLibrariesLibrary[]>(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_LIBRARIES_INITIAL_FIXTURES : [],
  );
  const [loading, setLoading] = useState<boolean>(!isFrontendDemoModeEnabled());
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLibrariesDirectory();
      if (!res.success) {
        throw new Error(res.message || 'Failed to load libraries');
      }
      const items = extractSuperadminArray(res);
      if (items) {
        setLibraries(items as SuperadminLibrariesLibrary[]);
        return;
      }
      setLibraries([]);
    } catch (err) {
      if (isFrontendDemoModeEnabled()) {
        setLibraries(SUPERADMIN_LIBRARIES_INITIAL_FIXTURES.map((library) => ({ ...library })));
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load libraries');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const createLibrary = useCallback(async (input: { code: string; name: string; city: string }) => {
    const cleanCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32) || 'LIB001';
    const payload = {
      code: cleanCode,
      name: input.name.trim().slice(0, 120),
      city: input.city.trim().slice(0, 120) || 'New Delhi',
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
    if (!isFrontendDemoModeEnabled()) {
      if (updates.adminPanelEnabled !== undefined || updates.managerModules !== undefined) {
        const settingsPayload: Record<string, unknown> = {
          ...(updates.adminPanelEnabled !== undefined ? { adminPanelEnabled: Boolean(updates.adminPanelEnabled) } : {}),
          ...(updates.managerModules !== undefined ? { managerModules: updates.managerModules } : {}),
        };
        const res = await updateLibrarySettings(id, settingsPayload, createIdempotencyKey(), revision);
        if (!res.success) throw new Error(res.message || 'Failed to update library settings');
      } else {
        const rawCode = String((updates as Record<string, unknown>).code ?? (library as unknown as Record<string, unknown>).code ?? library.id.slice(0, 8)).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        const draftPayload = {
          code: rawCode || 'LIB001',
          name: String(updates.name ?? library.name).trim(),
          city: String((updates as Record<string, unknown>).city ?? (library as unknown as Record<string, unknown>).city ?? 'New Delhi').trim(),
        };
        const res = await updateLibraryDirectoryEntry(id, draftPayload, createIdempotencyKey(), revision);
        if (!res.success) throw new Error(res.message || 'Failed to update library');
      }
      await refetch();
      return;
    }
    setLibraries((current) => current.map((candidate) => candidate.id === id ? { ...candidate, ...updates } : candidate));
  }, [libraries, refetch]);

  const toggleStatus = useCallback(async (id: string) => {
    const library = libraries.find((candidate) => candidate.id === id);
    if (!library) throw new Error('Library not found.');
    const revision = typeof (library as unknown as { revision?: unknown }).revision === 'number'
      ? (library as unknown as { revision: number }).revision
      : 0;
    const nextStatus = String(library.status ?? '').toUpperCase() === 'ACTIVE' ? 'Maintenance' : 'Active';
    if (!isFrontendDemoModeEnabled()) {
      const res = await updateLibraryStatus(id, { status: nextStatus }, createIdempotencyKey(), revision);
      if (!res.success) throw new Error(res.message || 'Failed to update library status');
      await refetch();
      return;
    }
    setLibraries((current) => current.map((candidate) => candidate.id === id ? { ...candidate, status: nextStatus } : candidate));
  }, [libraries, refetch]);

  return { libraries, loading, error, createLibrary, updateLibrary, toggleStatus, refetch };
}
