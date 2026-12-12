'use client';
// DATA FLOW: settings_support route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { createAdminSupportTicket, fetchAdminSupportTickets } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { ADMIN_SUPPORT_DEMO_TICKETS } from '@/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.demo_data';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
  const t = useTranslations('ADMIN_SUPPORT');
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveTickets, setLiveTickets] = useState<LiveSupportTicketItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadLiveTickets = useCallback(() => {
    if (isDemoMode) return;
    setIsLoading(true);
    void fetchAdminSupportTickets(selectedBranchId)
      .then((res) => {
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load support tickets.', { id: 'admin-settings-support-tickets-fetch-error' });
          return;
        }
        setLiveTickets(mapRawTickets(res.data));
      })
      .catch((err) => {
        setLiveTickets([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load support tickets.', { id: 'admin-settings-support-tickets-fetch-error' });
      })
      .finally(() => setIsLoading(false));
  }, [isDemoMode, selectedBranchId]);

  useEffect(() => {
    loadLiveTickets();
  }, [loadLiveTickets]);

  const tickets = useMemo<LiveSupportTicketItem[]>(() => {
    if (!isDemoMode) return liveTickets;
    return ADMIN_SUPPORT_DEMO_TICKETS.map((ticket) => ({
      id: ticket.id,
      subject: t(ticket.subjectKey),
      category: t(ticket.categoryKey),
      priority: ticket.priority === 'high' ? 'high' : 'low',
      status: ticket.status === 'open' ? 'open' : 'resolved',
      replies: ticket.replies,
      date: t(ticket.dateKey),
    }));
  }, [isDemoMode, liveTickets, t]);

  return { tickets, isLoading, isDemoMode, reload: loadLiveTickets };
}

export function useAdminCreateSupportTicket() {
  const t = useTranslations('ADMIN_SUPPORT');
  const isDemoMode = isFrontendDemoModeEnabled();

  const submitTicket = useCallback(
    async (
      params: { branchId?: string; category: string; priority: string; subject: string; description: string },
      onCreated: (ticket: CreatedSupportTicketItem) => void,
    ) => {
      if (isDemoMode) {
        const ticket: CreatedSupportTicketItem = {
          id: `SUP-DEMO-${Date.now()}`,
          category: params.category,
          priority: params.priority,
          subject: params.subject.trim(),
          description: params.description.trim(),
          createdAt: new Date().toISOString(),
        };
        onCreated(ticket);
        toast.success(t('DEMO_TICKET_CREATED', { id: ticket.id }), { id: 'admin-settings-support-ticket-created' });
        return;
      }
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
        toast.success(t('DEMO_TICKET_CREATED', { id: ticket.id }), { id: 'admin-settings-support-ticket-created' });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('SUBMIT_BLOCKED'), { id: 'admin-settings-support-ticket-create-error' });
      }
    },
    [isDemoMode, t],
  );

  return { submitTicket, isDemoMode };
}
