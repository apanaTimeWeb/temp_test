'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  createSupportTicket,
  fetchSupportTickets,
  transitionSupportTicket,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { mapBackendTicketToUi } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';
import type { SuperadminSupportTicket } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

export function useSuperadminSupportTicketsOverview() {
  const [tickets, setTickets] = useState<SuperadminSupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const idempotencyRef = useRef<{ action: string; key: string } | null>(null);

  const getIdempotencyKey = useCallback((action: string) => {
    if (idempotencyRef.current?.action === action) {
      return idempotencyRef.current.key;
    }
    const key = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${action}-${Date.now()}`;
    idempotencyRef.current = { action, key };
    return key;
  }, []);

  const loadTickets = useCallback(async (signal?: { active: boolean }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSupportTickets();
      if (signal && !signal.active) return;
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        const message = res.message || 'Failed to load support tickets';
        setError(message);
        toast.error(message, { id: 'superadmin:support_tickets:load-error' });
        return;
      }
      const items = extractSuperadminArray(res);
      if (!items) {
        const message = (res as { message?: string } | null)?.message || 'Failed to load support tickets';
        setError(message);
        toast.error(message, { id: 'superadmin:support_tickets:load-error' });
        return;
      }
      setTickets(items.map((item) => mapBackendTicketToUi((item ?? {}) as Record<string, unknown>)));
    } catch (err) {
      if (signal && !signal.active) return;
      const message = err instanceof Error ? err.message : 'Failed to load support tickets';
      setError(message);
      toast.error(message, { id: 'superadmin:support_tickets:load-error' });
    } finally {
      if (!signal || signal.active) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const signal = { active: true };
    void loadTickets(signal);
    return () => { signal.active = false; };
  }, [loadTickets]);

  const handleTransitionTicket = useCallback(async (
    updated: SuperadminSupportTicket,
    onSuccess: (ticket: SuperadminSupportTicket) => void,
  ) => {
    const transitionPayload: Record<string, unknown> = {
      status: updated.status,
      priority: updated.priority,
      assignedTo: updated.assignee,
      ...(updated.escalation?.escalatedTo ? { escalatedTo: updated.escalation.escalatedTo } : {}),
      ...(updated.escalation ? { escalation: updated.escalation } : {}),
      ...(updated.resolution?.notes ? { resolutionNotes: updated.resolution.notes } : {}),
      ...(updated.resolution ? { resolution: updated.resolution } : {}),
      ...(updated.messages ? { messages: updated.messages, replies: updated.messages.length } : {}),
      ...(updated.internalNotes ? { internalNotes: updated.internalNotes } : {}),
      ...(updated.attachmentsList
        ? { attachmentsList: updated.attachmentsList, hasAttachment: updated.attachmentsList.length > 0 }
        : {}),
      ...(updated.timeLimitedAccess ? { timeLimitedAccess: updated.timeLimitedAccess } : {}),
    };
    const key = getIdempotencyKey(`transition-${updated.id}-${updated.status}-${Date.now()}`);
    try {
      const res = await transitionSupportTicket(updated.id, transitionPayload, key);
      if (!res.success) {
        toast.error(res.message || 'Failed to update ticket', { id: 'superadmin:support_tickets:update-error' });
        return;
      }
      idempotencyRef.current = null;
      const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
      const savedTicket = mapBackendTicketToUi(raw ?? {}, updated);
      setTickets((current) => current.map((ticket) => (ticket.id === updated.id ? savedTicket : ticket)));
      onSuccess(savedTicket);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update ticket', {
        id: 'superadmin:support_tickets:update-error',
      });
    }
  }, [getIdempotencyKey]);

  const handleCreateTicket = useCallback(async (
    newTicket: SuperadminSupportTicket,
    onSuccess: (saved: SuperadminSupportTicket) => void,
  ) => {
    const payload: Record<string, unknown> = {
      libraryId: newTicket.tenant.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lib-default',
      tenantName: newTicket.tenant.trim(),
      category: newTicket.category,
      priority: newTicket.priority,
      subject: newTicket.subject.trim(),
      ...(newTicket.desc?.trim() ? { desc: newTicket.desc.trim() } : {}),
      ...(newTicket.contact?.trim() ? { contact: newTicket.contact.trim() } : {}),
      ...(newTicket.phone?.trim() ? { phone: newTicket.phone.trim() } : {}),
      ...(newTicket.email?.trim() ? { email: newTicket.email.trim() } : {}),
      ...(newTicket.messages && newTicket.messages.length > 0 ? { messages: newTicket.messages } : {}),
    };
    const key = getIdempotencyKey(`create-${String(payload.libraryId)}-${String(payload.subject)}`);
    try {
      const res = await createSupportTicket(payload, key);
      if (!res.success) {
        toast.error(res.message || 'Failed to create support ticket', { id: 'superadmin:support_tickets:create-error' });
        return;
      }
      idempotencyRef.current = null;
      const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
      const savedTicket = mapBackendTicketToUi(raw ?? {}, newTicket);
      setTickets((prev) => [savedTicket, ...prev]);
      onSuccess(savedTicket);
      void loadTickets();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create support ticket', {
        id: 'superadmin:support_tickets:create-error',
      });
    }
  }, [getIdempotencyKey, loadTickets]);

  return {
    tickets,
    loading,
    error,
    reload: () => void loadTickets(),
    handleTransitionTicket,
    handleCreateTicket,
  };
}
