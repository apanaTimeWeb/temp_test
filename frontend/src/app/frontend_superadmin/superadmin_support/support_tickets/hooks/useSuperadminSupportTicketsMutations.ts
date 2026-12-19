'use client';
// RESPONSIBILITY: Payload-scoped idempotent mutations for support_tickets (split from overview hook <=150 lines).

import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createSupportTicket,
  transitionSupportTicket,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import {
  SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS,
  type SupportTicketsQueryScope,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets.query_keys';
import {
  buildSupportTicketCreatePayload,
  buildSupportTicketTransitionPayload,
  mapBackendTicketToUi,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';
import type { SuperadminSupportTicket } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

export function useSuperadminSupportTicketsMutations(scope: SupportTicketsQueryScope) {
  const queryClient = useQueryClient();
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const keyFor = useCallback((intent: string) => {
    const existing = intentKeysRef.current.get(intent);
    if (existing) return existing;
    const key = createIdempotencyKey();
    intentKeysRef.current.set(intent, key);
    return key;
  }, []);

  const transitionMutation = useMutation({
    mutationFn: async (updated: SuperadminSupportTicket) => {
      const payload = buildSupportTicketTransitionPayload(updated);
      const intent = `transition:${updated.id}:${JSON.stringify(payload)}`;
      const res = await transitionSupportTicket(updated.id, payload, keyFor(intent));
      intentKeysRef.current.delete(intent);
      return { res, updated };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedLists(scope) });
    },
    onError: (err) => {
      toast.error('Failed to update support ticket', { id: 'superadmin:support_tickets:update-error' });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newTicket: SuperadminSupportTicket) => {
      const payload = buildSupportTicketCreatePayload(newTicket);
      const intent = `create:${JSON.stringify(payload)}`;
      const res = await createSupportTicket(payload, keyFor(intent));
      intentKeysRef.current.delete(intent);
      return { res, newTicket };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedLists(scope) });
    },
    onError: (err) => {
      toast.error('Failed to create support ticket', { id: 'superadmin:support_tickets:create-error' });
    },
  });

  const handleTransitionTicket = useCallback(async (updated: SuperadminSupportTicket, onSuccess?: (t: SuperadminSupportTicket) => void) => {
    try {
      const result = await transitionMutation.mutateAsync(updated);
      onSuccess?.(mapBackendTicketToUi(result.res.ticket, updated));
    } catch { /* surfaced via onError toast */ }
  }, [transitionMutation]);

  const handleCreateTicket = useCallback(async (newTicket: SuperadminSupportTicket, onSuccess?: (t: SuperadminSupportTicket) => void) => {
    try {
      const result = await createMutation.mutateAsync(newTicket);
      onSuccess?.(mapBackendTicketToUi(result.res.ticket, newTicket));
    } catch { /* surfaced via onError toast */ }
  }, [createMutation]);

  return { isSaving: transitionMutation.isPending || createMutation.isPending, handleTransitionTicket, handleCreateTicket };
}
