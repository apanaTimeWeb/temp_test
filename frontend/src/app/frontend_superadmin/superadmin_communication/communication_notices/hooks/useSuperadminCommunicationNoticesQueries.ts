// FLOW: Feature component -> hooks/useSuperadminCommunicationNoticesQueries.ts -> api/* -> returned state and actions.
'use client';
import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/api/superadmin_communication_notices.query_keys';
import { readCommunicationNoticesScope } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesEnvelope';
import {
  fetchSuperadminCommunicationNotices,
  fetchSuperadminCommunicationTargetLibraries,
  createSuperadminCommunicationNotice,
  updateSuperadminCommunicationNotice,
  deleteSuperadminCommunicationNotice,
  broadcastSuperadminCommunicationNotice,
  type SuperadminCommunicationNoticeMutationPayload,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/api/superadmin_communication_notices_read.api';

export function useSuperadminCommunicationNoticesQuery() {
  const scope = useMemo(() => readCommunicationNoticesScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS.scopedLists(scope),
    queryFn: fetchSuperadminCommunicationNotices,
  });
}

export function useSuperadminCommunicationTargetLibrariesQuery(enabled: boolean) {
  const scope = useMemo(() => readCommunicationNoticesScope(), []);
  return useQuery({
    queryKey: [...SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS.scopedLists(scope), 'target-libraries'],
    queryFn: fetchSuperadminCommunicationTargetLibraries,
    enabled,
    staleTime: 60_000,
  });
}

export function useSuperadminCommunicationNoticesMutations() {
  const queryClient = useQueryClient();
  const scope = useMemo(() => readCommunicationNoticesScope(), []);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const keyFor = (intent: string) => {
    const existing = intentKeysRef.current.get(intent);
    if (existing) return existing;
    const key = createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    return key;
  };

  const invalidateNotices = useCallback(
    () => queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS.scopedLists(scope) }),
    [queryClient, scope],
  );

  const createMutation = useMutation({
    mutationFn: async (payload: SuperadminCommunicationNoticeMutationPayload & { title: string; message: string; validTill: string }) => {
      const intent = `create:${JSON.stringify(payload)}`;
      const res = await createSuperadminCommunicationNotice(payload, keyFor(intent));
      intentKeysRef.current.delete(intent);
      return res;
    },
    onSuccess: invalidateNotices,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: SuperadminCommunicationNoticeMutationPayload }) => {
      const intent = `update:${id}:${JSON.stringify(payload)}`;
      const res = await updateSuperadminCommunicationNotice(id, payload, keyFor(intent));
      intentKeysRef.current.delete(intent);
      return res;
    },
    onSuccess: invalidateNotices,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const intent = `delete:${id}`;
      const res = await deleteSuperadminCommunicationNotice(id, keyFor(intent));
      intentKeysRef.current.delete(intent);
      return res;
    },
    onSuccess: invalidateNotices,
  });

  const broadcastMutation = useMutation({
    mutationFn: async (id: string) => {
      const intent = `broadcast:${id}`;
      const res = await broadcastSuperadminCommunicationNotice(id, keyFor(intent));
      intentKeysRef.current.delete(intent);
      return res;
    },
    onSuccess: invalidateNotices,
  });

  return {
    invalidateNotices,
    createNotice: useCallback((p: SuperadminCommunicationNoticeMutationPayload & { title: string; message: string; validTill: string }) => createMutation.mutateAsync(p), [createMutation]),
    updateNotice: useCallback((id: string, p: SuperadminCommunicationNoticeMutationPayload) => updateMutation.mutateAsync({ id, payload: p }), [updateMutation]),
    deleteNotice: useCallback((id: string) => deleteMutation.mutateAsync(id), [deleteMutation]),
    broadcastNotice: useCallback((id: string) => broadcastMutation.mutateAsync(id), [broadcastMutation]),
    isSaving: createMutation.isPending || updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isBroadcasting: broadcastMutation.isPending,
  };
}
