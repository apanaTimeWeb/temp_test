// FLOW: Feature component -> superadmin_communication/communication_notices/hooks/useSuperadminCommunicationNoticesQueries.ts -> api/* -> returned state and actions.
'use client';
/** Responsibility: Communication Notices query and mutation lifecycle; owns list query, mutations, and cache invalidation. */
import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

  const createMutation = useMutation({
    mutationFn: (payload: { title: string; message: string; validTill: string; targetLibrariesCount?: number }) =>
      createSuperadminCommunicationNotice(payload, createIdempotencyKey()),
    onSuccess: invalidateNotices,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { title?: string; message?: string; validTill?: string; targetLibrariesCount?: number } }) =>
      updateSuperadminCommunicationNotice(id, payload, createIdempotencyKey()),
    onSuccess: invalidateNotices,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSuperadminCommunicationNotice(id, createIdempotencyKey()),
    onSuccess: invalidateNotices,
  });

  const broadcastMutation = useMutation({
    mutationFn: (id: string) => broadcastSuperadminCommunicationNotice(id, createIdempotencyKey()),
    onSuccess: invalidateNotices,
  });

  const createNotice = useCallback(
    (payload: { title: string; message: string; validTill: string; targetLibrariesCount?: number }) =>
      createMutation.mutateAsync(payload),
    [createMutation],
  );

  const updateNotice = useCallback(
    (id: string, payload: { title?: string; message?: string; validTill?: string; targetLibrariesCount?: number }) =>
      updateMutation.mutateAsync({ id, payload }),
    [updateMutation],
  );

  const deleteNotice = useCallback(
    (id: string) => deleteMutation.mutateAsync(id),
    [deleteMutation],
  );

  const broadcastNotice = useCallback(
    (id: string) => broadcastMutation.mutateAsync(id),
    [broadcastMutation],
  );

  return {
    invalidateNotices,
    createNotice,
    updateNotice,
    deleteNotice,
    broadcastNotice,
    isSaving: createMutation.isPending || updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isBroadcasting: broadcastMutation.isPending,
  };
}
