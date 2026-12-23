// RESPONSIBILITY: Own TanStack Query v5 server state and retry-safe idempotent mutations for libraries overview.
// FLOW: Feature component -> useSuperadminLibrariesOverview -> TanStack Query / typed API -> normalized state and actions.
'use client';

import { useCallback, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  fetchLibrariesDirectory, createLibraryDirectoryEntry, createLibraryAdminAccount,
  startLibraryImpersonation, updateLibraryDirectoryEntry, updateLibraryStatus,
  updateLibrarySettings, deleteLibraryDirectoryEntry,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import {
  SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS,
  type LibrariesOverviewQueryScope,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.query_keys';
import { extractLibrariesOverviewArray } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewEnvelope';
import {
  buildCreateLibraryPayload, buildReplaceLibraryPayload, normalizeDirectoryRow, readLibraryRevision,
  type CreateLibraryInput,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewMappers';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { LibrariesOverviewRequestError } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewError';

function readSessionScope(): LibrariesOverviewQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminLibrariesOverview() {
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSessionScope(), []);
  const intentKeysRef = useRef<Map<string, string>>(new Map());
  const listFilters = useMemo(() => ({ limit: 100 }), []);

  const getIntentKey = useCallback((slot: string) => {
    const existing = intentKeysRef.current.get(slot);
    if (existing) return existing;
    const next = createIdempotencyKey();
    intentKeysRef.current.set(slot, next);
    return next;
  }, []);

  const clearIntentKey = useCallback((slot: string) => {
    intentKeysRef.current.delete(slot);
  }, []);

  const listQuery = useQuery({
    queryKey: SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS.scopedList(scope, listFilters),
    queryFn: async () => {
      const res = await fetchLibrariesDirectory(listFilters);
      if (!res.success) throw new Error('Failed to load libraries');
      return extractLibrariesOverviewArray(res).map((row) => normalizeDirectoryRow((row ?? {}) as Record<string, unknown>));
    },
  });

  const libraries = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const refetch = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS.scopedAll(scope) });
  }, [queryClient, scope]);

  const createLibrary = useCallback(async (input: CreateLibraryInput) => {
    const payload = buildCreateLibraryPayload(input);
    const slotKey = typeof payload.code === 'string' && payload.code ? payload.code : `${String(payload.name ?? '').toLowerCase()}:${String(payload.city ?? '').toLowerCase()}`;
    const slot = `create:${slotKey}`;
    const res = await createLibraryDirectoryEntry(payload, getIntentKey(slot));
    if (!res.success) throw new LibrariesOverviewRequestError('Failed to create library', res.statusCode, res.errorCode);
    clearIntentKey(slot);
    await refetch();
    return res;
  }, [getIntentKey, clearIntentKey, refetch]);

  const updateLibrary = useCallback(async (id: string, updates: Partial<SuperadminLibrariesLibrary>) => {
    const library = libraries.find((c) => c.id === id);
    if (!library) throw new Error('Library not found.');
    const revision = readLibraryRevision(library) ?? 0;
    const isSettings = updates.adminPanelEnabled !== undefined || updates.managerModules !== undefined;
    const slot = `${isSettings ? 'settings' : 'replace'}:${id}:${revision}`;
    const res = isSettings
      ? await updateLibrarySettings(
          id,
          {
            ...(updates.adminPanelEnabled !== undefined ? { adminPanelEnabled: Boolean(updates.adminPanelEnabled) } : {}),
            ...(updates.managerModules !== undefined ? { managerModules: updates.managerModules } : {}),
          },
          getIntentKey(slot),
          revision,
        )
      : await updateLibraryDirectoryEntry(id, buildReplaceLibraryPayload(library, updates), getIntentKey(slot), revision);
    if (!res.success) throw new LibrariesOverviewRequestError('Failed to update library', res.statusCode, res.errorCode);
    clearIntentKey(slot);
    await refetch();
  }, [libraries, getIntentKey, clearIntentKey, refetch]);

  const toggleStatus = useCallback(async (id: string) => {
    const library = libraries.find((c) => c.id === id);
    if (!library) throw new Error('Library not found.');
    const revision = readLibraryRevision(library) ?? 0;
    const nextStatus = String(library.status ?? '').toUpperCase() === 'ACTIVE' ? 'Maintenance' : 'Active';
    const slot = `status:${id}:${nextStatus}:${revision}`;
    const res = await updateLibraryStatus(id, { status: nextStatus }, getIntentKey(slot), revision);
    if (!res.success) throw new LibrariesOverviewRequestError('Failed to update library status', res.statusCode, res.errorCode);
    clearIntentKey(slot);
    await refetch();
  }, [libraries, getIntentKey, clearIntentKey, refetch]);

  const provisionMainAdmin = useCallback(async (
    libraryId: string,
    adminAccount: { name: string; username?: string; email: string; phone?: string; password?: string },
  ) => {
    const keyIdentity = (adminAccount.username ?? adminAccount.email).trim().toLowerCase();
    const slot = `admin:${libraryId}:${keyIdentity}`;
    const res = await createLibraryAdminAccount(libraryId, adminAccount, getIntentKey(slot));
    if (!res.success) throw new LibrariesOverviewRequestError('Failed to provision admin user', res.statusCode, res.errorCode);
    clearIntentKey(slot);
    await refetch();
    return res;
  }, [getIntentKey, clearIntentKey, refetch]);

  const impersonateLibrary = useCallback(async (libraryId: string, payload: { reason: string; ticketRef?: string }) => {
    const slot = `impersonate:${libraryId}:${payload.ticketRef ?? 'default'}`;
    const res = await startLibraryImpersonation(libraryId, payload, getIntentKey(slot));
    if (!res.success) throw new LibrariesOverviewRequestError('Failed to authorize impersonation session', res.statusCode, res.errorCode);
    clearIntentKey(slot);
    return res;
  }, [getIntentKey, clearIntentKey]);

  const deleteLibrary = useCallback(async (id: string) => {
    const rev = readLibraryRevision(libraries.find((c) => c.id === id));
    const slot = `delete:${id}:${rev ?? 'none'}`;
    const res = await deleteLibraryDirectoryEntry(id, getIntentKey(slot), rev);
    if (!res.success) throw new LibrariesOverviewRequestError('Failed to delete library', res.statusCode, res.errorCode);
    clearIntentKey(slot);
    await refetch();
    return res;
  }, [libraries, getIntentKey, clearIntentKey, refetch]);

  return {
    libraries,
    loading: listQuery.isPending,
    error: listQuery.isError ? 'Failed to load libraries' : null,
    createLibrary, provisionMainAdmin, impersonateLibrary, updateLibrary, toggleStatus, deleteLibrary, refetch,
  };
}
