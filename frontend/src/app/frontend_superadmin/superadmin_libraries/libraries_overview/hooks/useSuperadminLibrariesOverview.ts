// RESPONSIBILITY: Own module-local state or interaction logic for libraries overview; it does not imply persistence beyond verified contracts.
// FLOW: Feature component -> superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview.ts -> local state/typed dependencies -> returned state and actions.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchLibrariesDirectory,
  updateLibraryDirectoryEntry,
  updateLibraryStatus,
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
      const items = extractSuperadminArray(res);
      if (items) {
        setLibraries(items as any);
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

  const updateLibrary = useCallback(async (id: string, updates: Partial<SuperadminLibrariesLibrary>) => {
    if (!libraries.some((library) => library.id === id)) {
      throw new Error('Library not found.');
    }
    if (!isFrontendDemoModeEnabled()) {
      await updateLibraryDirectoryEntry(id, updates as Record<string, unknown>, createIdempotencyKey(), 1);
      await refetch();
      return;
    }
    setLibraries((current) => current.map((library) => library.id === id ? { ...library, ...updates } : library));
  }, [libraries, refetch]);

  const toggleStatus = useCallback(async (id: string) => {
    const library = libraries.find((candidate) => candidate.id === id);
    if (!library) throw new Error('Library not found.');
    const nextStatus = library.status === 'Active' ? 'Maintenance' : 'Active';
    if (!isFrontendDemoModeEnabled()) {
      await updateLibraryStatus(id, { status: nextStatus }, createIdempotencyKey(), 1);
      await refetch();
      return;
    }
    setLibraries((current) => current.map((candidate) => candidate.id === id ? { ...candidate, status: nextStatus } : candidate));
  }, [libraries, refetch]);

  return { libraries, loading, error, updateLibrary, toggleStatus, refetch };
}
