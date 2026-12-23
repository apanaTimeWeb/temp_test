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
  uploadAdminSupportAttachment,
  type AdminSupportTicketDto,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import {
  mapAdminSupportTicketDto,
  mapAdminSupportTicketList,
  type LiveSupportTicketItem,
  type LiveSupportTicketMessage,
  type SupportTicketLifecycleStatus,
  type SupportTicketPriority,
} from '@/app/frontend_admin/admin_settings/settings_support/utils/adminSettingsSupportTicketMapper';
import { resolveAdminSettingsSupportErrorMessage, toSupportApiError } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef } from 'react';

export type { LiveSupportTicketItem, LiveSupportTicketMessage, SupportTicketLifecycleStatus, SupportTicketPriority };

export interface CreatedSupportTicketItem {
  id: string;
  ticketCode?: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  createdAt: string;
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
      return res.data ? mapAdminSupportTicketList(res.data) : [];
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
      return res.data ? mapAdminSupportTicketDto(res.data as unknown as Record<string, unknown>) : null;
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
    params: { branchId?: string; category: string; priority: string; subject: string; description: string; attachmentFile?: File | null },
    onCreated: (ticket: CreatedSupportTicketItem) => void,
  ) => {
    if (createMutation.isPending) return;
    if (!params.branchId) { toast.error(t('BRANCH_REQUIRED'), { id: 'admin-settings-support-ticket-create-error' }); return; }
    const body = { branchId: params.branchId, category: params.category, priority: params.priority.toUpperCase(), subject: params.subject.trim(), description: params.description.trim() };
    const sig = JSON.stringify({ op: 'CREATE_TICKET', body });
    if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
    try {
      const res = await createMutation.mutateAsync({ body, idempotencyKey: createKeyRef.current.key });
      const dataRec = (res.data ?? null) as Partial<AdminSupportTicketDto> | null;
      const createdId = dataRec?.id ? String(dataRec.id) : '';
      const ticketCode = dataRec?.ticketCode ? String(dataRec.ticketCode) : undefined;
      if (params.attachmentFile && createdId) {
        const upRes = await uploadAdminSupportAttachment(createdId, params.attachmentFile).catch(() => null);
        if (!upRes?.success) toast.warning(t('ATTACHMENT_UPLOAD_FAILED'), { id: 'admin-settings-support-attachment-error' });
        else await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.lists() });
      }
      onCreated({ id: createdId || ticketCode || '', ...(ticketCode ? { ticketCode } : {}), category: params.category, priority: params.priority, subject: params.subject.trim(), description: params.description.trim(), createdAt: dataRec?.createdAt ?? new Date().toISOString() });
      toast.success(t('TICKET_CREATED_TOAST', { ref: ticketCode || createdId }), { id: 'admin-settings-support-ticket-created' });
    } catch (err) {
      toast.error(resolveAdminSettingsSupportErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('SUBMIT_BLOCKED') }), { id: 'admin-settings-support-ticket-create-error' });
    }
  }, [createMutation, queryClient, t]);

  return { submitTicket, isSubmitting: createMutation.isPending };
}
