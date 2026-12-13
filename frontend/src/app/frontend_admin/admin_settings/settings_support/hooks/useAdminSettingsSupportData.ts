'use client';
// DATA FLOW: settings_support route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { createAdminSupportTicket, fetchAdminSupportTickets } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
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
      subject: String(r.subject ?? 'Support Ticket'),
      category: String(r.category ?? 'other'),
      priority: rawPriority === 'HIGH' || rawPriority === 'URGENT' ? 'high' : rawPriority === 'LOW' ? 'low' : 'medium',
      status: rawStatus === 'RESOLVED' || rawStatus === 'CLOSED' ? 'resolved' : 'open',
      replies: Number(r.repliesCount ?? r.replies ?? 0),
      date: String(r.createdAt ?? '').slice(0, 10) || '—',
    };
  });
}

export function useAdminSupportTicketsData(selectedBranchId?: string) {
  const [tickets, setTickets] = useState<LiveSupportTicketItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadLiveTickets = useCallback(() => {
    setIsLoading(true);
    void fetchAdminSupportTickets(selectedBranchId)
      .then((res) => {
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load support tickets.', { id: 'admin-settings-support-tickets-fetch-error' });
          return;
        }
        setTickets(mapRawTickets(res.data));
      })
      .catch((err) => {
        setTickets([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load support tickets.', { id: 'admin-settings-support-tickets-fetch-error' });
      })
      .finally(() => setIsLoading(false));
  }, [selectedBranchId]);

  useEffect(() => {
    loadLiveTickets();
  }, [loadLiveTickets]);

  return { tickets, isLoading, reload: loadLiveTickets };
}

export function useAdminCreateSupportTicket() {
  const t = useTranslations('ADMIN_SUPPORT');

  const submitTicket = useCallback(
    async (
      params: { branchId?: string; category: string; priority: string; subject: string; description: string },
      onCreated: (ticket: CreatedSupportTicketItem) => void,
    ) => {
      if (!params.branchId) {
        toast.error('No active branch selected for support ticket.', { id: 'admin-settings-support-ticket-create-error' });
        return;
      }
      try {
        const res = await createAdminSupportTicket({
          branchId: params.branchId,
          category: params.category,
          priority: params.priority.toUpperCase(),
          subject: params.subject.trim(),
          description: params.description.trim(),
        });
        if (!res.success) {
          toast.error(res.message || t('SUBMIT_BLOCKED'), { id: 'admin-settings-support-ticket-create-error' });
          return;
        }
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
    [t],
  );

  return { submitTicket };
}
