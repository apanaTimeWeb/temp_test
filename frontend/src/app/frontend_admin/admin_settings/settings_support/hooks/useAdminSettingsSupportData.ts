'use client';
// DATA FLOW: settings_support route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_SETTINGS_SUPPORT_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.query_keys';
import { createAdminSupportTicket, fetchAdminSupportTickets } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { createIdempotencyKey } from '@/lib/api';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export interface LiveSupportTicketItem {
  id: string;
  subject: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'resolved';
  replies: number;
  date: string;
}

export interface CreatedSupportTicketItem {
  id: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  createdAt: string;
}

function mapRawTickets(data: unknown): LiveSupportTicketItem[] {
  const rows = Array.isArray(data) ? data : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items) ? (data as { items: unknown[] }).items : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const rawStatus = String(r.status ?? 'OPEN').toUpperCase();
    const rawPriority = String(r.priority ?? 'MEDIUM').toUpperCase();
    return {
      id: String(r.id ?? ''),
      subject: displayValue(r.subject),
      category: displayValue(r.category),
      priority: rawPriority === 'HIGH' || rawPriority === 'URGENT' ? 'high' : rawPriority === 'LOW' ? 'low' : 'medium',
      status: rawStatus === 'RESOLVED' || rawStatus === 'CLOSED' ? 'resolved' : 'open',
      replies: Number(r.repliesCount ?? r.replies ?? 0),
      date: displayValue(String(r.createdAt ?? '').slice(0, 10)),
    };
  });
}

export function useAdminSupportTicketsData(selectedBranchId?: string) {
  const ticketsQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.list({ branchId: selectedBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<LiveSupportTicketItem[]> => {
      const res = await fetchAdminSupportTickets(selectedBranchId);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load support tickets.');
      }
      if (!res.data) return [];
      return mapRawTickets(res.data);
    },
  });

  return {
    tickets: ticketsQuery.data ?? [],
    isLoading: ticketsQuery.isLoading,
    isError: ticketsQuery.isError,
    error: ticketsQuery.error,
    reload: ticketsQuery.refetch,
  };
}

export function useAdminCreateSupportTicket() {
  const t = useTranslations('ADMIN_SUPPORT');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async (vars: {
      body: { branchId: string; category: string; priority: string; subject: string; description: string };
      idempotencyKey: string;
    }) => {
      const res = await createAdminSupportTicket(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw new Error(res.message || t('SUBMIT_BLOCKED'));
      }
      return res;
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.lists() });
    },
  });

  const submitTicket = useCallback(
    async (
      params: { branchId?: string; category: string; priority: string; subject: string; description: string },
      onCreated: (ticket: CreatedSupportTicketItem) => void,
    ) => {
      if (!params.branchId) {
        toast.error('No active branch selected for support ticket.', { id: 'admin-settings-support-ticket-create-error' });
        return;
      }
      const idempotencyKey = createKeyRef.current ?? (createKeyRef.current = createIdempotencyKey());
      try {
        const res = await createMutation.mutateAsync({
          body: {
            branchId: params.branchId,
            category: params.category,
            priority: params.priority.toUpperCase(),
            subject: params.subject.trim(),
            description: params.description.trim(),
          },
          idempotencyKey,
        });
        const createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? String((res.data as Record<string, unknown>).id) : `SUP-${Date.now()}`;
        const ticket: CreatedSupportTicketItem = {
          id: createdId,
          category: params.category,
          priority: params.priority,
          subject: params.subject.trim(),
          description: params.description.trim(),
          createdAt: new Date().toISOString(),
        };
        onCreated(ticket);
        toast.success(`Support ticket created (${ticket.id})`, { id: 'admin-settings-support-ticket-created' });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('SUBMIT_BLOCKED'), { id: 'admin-settings-support-ticket-create-error' });
      }
    },
    [createMutation, t],
  );

  return { submitTicket };
}
