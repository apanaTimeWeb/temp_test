// FLOW: Feature component -> superadmin_communication/communication_notices/hooks/useSuperadminCommunicationNoticesQueries.ts -> api/* -> returned state and actions.
'use client';
/** Responsibility: Communication Notices query and mutation lifecycle; owns list query, mutations, and cache invalidation. */
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/api/superadmin_communication_notices.query_keys';
import {
  fetchSuperadminCommunicationNotices,
  createSuperadminCommunicationNotice,
  updateSuperadminCommunicationNotice,
  deleteSuperadminCommunicationNotice,
  broadcastSuperadminCommunicationNotice,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/api/superadmin_communication_notices_read.api';

/**
 * Owns the communication notices query lifecycle for communication notices, keeping feature state and side effects within this leaf.
 * @returns The module-owned query result consumed by the caller.
 */
export function useSuperadminCommunicationNoticesQuery() {
  return useQuery({ queryKey: SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS.lists(), queryFn: fetchSuperadminCommunicationNotices });
}

/**
 * Owns the communication notices mutation & cache-invalidation lifecycle so UI components never import api/ directly.
 */
export function useSuperadminCommunicationNoticesMutations() {
  const queryClient = useQueryClient();

  const invalidateNotices = useCallback(
    () => queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS.lists() }),
    [queryClient],
  );

  const createNotice = useCallback(
    async (payload: { title: string; message: string; validTill: string; targetLibrariesCount?: number }) => {
      const res = await createSuperadminCommunicationNotice(payload, createIdempotencyKey());
      await invalidateNotices();
      return res;
    },
    [invalidateNotices],
  );

  const updateNotice = useCallback(
    async (id: string, payload: { title?: string; message?: string; validTill?: string; targetLibrariesCount?: number }) => {
      const res = await updateSuperadminCommunicationNotice(id, payload, createIdempotencyKey());
      await invalidateNotices();
      return res;
    },
    [invalidateNotices],
  );

  const deleteNotice = useCallback(
    async (id: string) => {
      const res = await deleteSuperadminCommunicationNotice(id, createIdempotencyKey());
      await invalidateNotices();
      return res;
    },
    [invalidateNotices],
  );

  const broadcastNotice = useCallback(
    async (id: string) => {
      const res = await broadcastSuperadminCommunicationNotice(id, createIdempotencyKey());
      await invalidateNotices();
      return res;
    },
    [invalidateNotices],
  );

  return { invalidateNotices, createNotice, updateNotice, deleteNotice, broadcastNotice };
}
