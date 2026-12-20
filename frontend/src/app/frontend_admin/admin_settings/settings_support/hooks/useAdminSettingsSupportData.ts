'use client';
// DATA FLOW: settings_support route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import {
  ADMIN_SETTINGS_SUPPORT_QUERY_KEYS,
  buildSettingsSupportScopeKey,
  readAdminSupportQueryScope,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.query_keys';
import {
  createAdminSupportTicket,
  fetchAdminSupportTicketDetail,
  fetchAdminSupportTickets,
  type AdminSupportTicketDto,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { resolveAdminSettingsSupportErrorMessage, toSupportApiError } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { displayValue } from '@/lib/display_value';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from '@/lib/toast';

export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type SupportTicketLifecycleStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface LiveSupportTicketItem {
  id: string; ticketCode: string; subject: string; description: string; category: string;
  priority: SupportTicketPriority; status: 'open' | 'resolved'; rawStatus: SupportTicketLifecycleStatus;
  replies: number; superadminTicketId: string | null; date: string;
}

export interface CreatedSupportTicketItem {
  id: string; ticketCode?: string; category: string; priority: string; subject: string; description: string; createdAt: string;
}

const normalizePriority = (raw: unknown): SupportTicketPriority => {
  const p = String(raw ?? 'MEDIUM').toUpperCase();
  return p === 'URGENT' || p === 'CRITICAL' ? 'critical' : p === 'HIGH' ? 'high' : p === 'LOW' ? 'low' : 'medium';
};

const normalizeRawStatus = (raw: unknown): SupportTicketLifecycleStatus => {
  const s = String(raw ?? 'OPEN').toUpperCase();
  return s === 'IN_PROGRESS' || s === 'RESOLVED' || s === 'CLOSED' ? s : 'OPEN';
};

function mapTicketDto(raw: Record<string, unknown>): LiveSupportTicketItem {
  const rawStatus = normalizeRawStatus(raw.status);
  return {
    id: String(raw.id ?? ''),
    ticketCode: typeof raw.ticketCode === 'string' && raw.ticketCode.trim() ? raw.ticketCode.trim() : '',
    subject: displayValue(raw.subject),
    description: typeof raw.description === 'string' ? raw.description : '',
    category: displayValue(raw.category),
    priority: normalizePriority(raw.priority),
    status: rawStatus === 'RESOLVED' || rawStatus === 'CLOSED' ? 'resolved' : 'open',
    rawStatus,
    replies: Number(raw.repliesCount ?? raw.replies ?? 0),
    superadminTicketId: typeof raw.superadminTicketId === 'string' ? raw.superadminTicketId : null,
    date: displayValue(String(raw.createdAt ?? '').slice(0, 10)),
  };
}

function mapRawTickets(data: unknown): LiveSupportTicketItem[] {
  const rows = Array.isArray(data) ? data : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items) ? (data as { items: unknown[] }).items : [];
  return rows.map((raw) => mapTicketDto((raw ?? {}) as Record<string, unknown>));
}

export function useAdminSupportTicketsData(selectedBranchId?: string) {
  const scope = readAdminSupportQueryScope(selectedBranchId);
  const scopeKey = buildSettingsSupportScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  const canKeep = prevScopeRef.current === scopeKey;
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const ticketsQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.list(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    queryFn: async (): Promise<LiveSupportTicketItem[]> => {
      const res = await fetchAdminSupportTickets(selectedBranchId, 1, 100);
      if (!res.success) throw toSupportApiError(res, 'Failed to load support tickets.');
      return res.data ? mapRawTickets(res.data) : [];
    },
  });
  return { tickets: ticketsQuery.data ?? [], isLoading: ticketsQuery.isLoading, isError: ticketsQuery.isError, error: ticketsQuery.error, reload: ticketsQuery.refetch };
}

export function useAdminSupportTicketDetail(ticketId: string | null) {
  const scope = readAdminSupportQueryScope();
  const detailQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.detail(ticketId ?? '', scope),
    enabled: Boolean(ticketId),
    queryFn: async (): Promise<LiveSupportTicketItem | null> => {
      if (!ticketId) return null;
      const res = await fetchAdminSupportTicketDetail(ticketId);
      if (!res.success) throw toSupportApiError(res, 'Failed to load ticket detail.');
      return res.data ? mapTicketDto(res.data as unknown as Record<string, unknown>) : null;
    },
  });
  return { ticket: detailQuery.data ?? null, isLoading: detailQuery.isLoading, isError: detailQuery.isError, error: detailQuery.error, reload: detailQuery.refetch };
}

export function useAdminCreateSupportTicket() {
  const t = useTranslations('ADMIN_SUPPORT');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const createMutation = useMutation({
    mutationFn: async (vars: { body: { branchId: string; category: string; priority: string; subject: string; description: string }; idempotencyKey: string }) => {
      const res = await createAdminSupportTicket(vars.body, vars.idempotencyKey);
      if (!res.success) throw toSupportApiError(res, t('SUBMIT_BLOCKED'));
      return res;
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.lists() });
    },
  });

  const submitTicket = useCallback(async (
    params: { branchId?: string; category: string; priority: string; subject: string; description: string },
    onCreated: (ticket: CreatedSupportTicketItem) => void,
  ) => {
    if (createMutation.isPending) return;
    if (!params.branchId) {
      toast.error(t('BRANCH_REQUIRED'), { id: 'admin-settings-support-ticket-create-error' });
      return;
    }
    const body = { branchId: params.branchId, category: params.category, priority: params.priority.toUpperCase(), subject: params.subject.trim(), description: params.description.trim() };
    const sig = JSON.stringify({ op: 'CREATE_TICKET', body });
    if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
    try {
      const res = await createMutation.mutateAsync({ body, idempotencyKey: createKeyRef.current.key });
      const dataRec = (res.data ?? null) as Partial<AdminSupportTicketDto> | null;
      const createdId = dataRec?.id ? String(dataRec.id) : '';
      const ticketCode = dataRec?.ticketCode ? String(dataRec.ticketCode) : undefined;
      onCreated({ id: createdId || ticketCode || '', ...(ticketCode ? { ticketCode } : {}), category: params.category, priority: params.priority, subject: params.subject.trim(), description: params.description.trim(), createdAt: dataRec?.createdAt ?? new Date().toISOString() });
      toast.success(t('TICKET_CREATED_TOAST', { ref: ticketCode || createdId }), { id: 'admin-settings-support-ticket-created' });
    } catch (err) {
      toast.error(resolveAdminSettingsSupportErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('SUBMIT_BLOCKED') }), { id: 'admin-settings-support-ticket-create-error' });
    }
  }, [createMutation, t]);

  return { submitTicket, isSubmitting: createMutation.isPending };
}
