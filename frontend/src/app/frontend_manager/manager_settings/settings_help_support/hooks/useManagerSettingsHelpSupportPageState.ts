import {
  fetchManagerHelpSupportAnnouncements,
  fetchManagerHelpSupportSystemStatus,
  fetchManagerHelpSupportTickets,
} from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import { MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.query_keys';
import type {
  ManagerSettingsHelpSupportTabName,
  ManagerSettingsHelpSupportTicketTab,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import {
  HelpSupportApiError,
  resolveHelpSupportErrorKey,
  resolveSafeHelpSupportErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportFormatting';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: settings_help_support page -> this hook (TanStack Query v5) -> settings_help_support.api -> backend. */
export function useManagerHelpSupportPageState(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_help_support.errors');
  const [activeTab, setActiveTab] = useState<ManagerSettingsHelpSupportTabName>('Support Tickets');
  const [ticketTab, setTicketTab] = useState<ManagerSettingsHelpSupportTicketTab>('My Tickets');
  const [serverPage, setServerPage] = useState(1);
  const [serverLimit] = useState(100);
  const [announcementsPage, setAnnouncementsPage] = useState(1);
  const [announcementsLimit] = useState(20);
  const [scope, setScope] = useState<{ libraryId?: string; branchId: string | null; userId: string }>({
    libraryId,
    branchId: null,
    userId: 'active-manager',
  });

  useEffect(() => {
    const user = getCurrentUser('manager');
    setScope({
      libraryId: libraryId ?? (typeof user?.libraryId === 'string' && user.libraryId.trim() ? user.libraryId.trim() : undefined),
      branchId: typeof user?.branchId === 'string' && user.branchId.trim() ? user.branchId.trim() : null,
      userId: typeof user?.id === 'string' && user.id.trim() ? user.id.trim() : 'active-manager',
    });
  }, [libraryId]);

  const ticketsQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.tickets(scope.libraryId, scope.branchId, scope.userId, serverPage, serverLimit),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await fetchManagerHelpSupportTickets({ page: serverPage, limit: serverLimit });
      if (!res.success) {
        logger.warn('Help support tickets fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new HelpSupportApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return { items: res.data, meta: res.meta };
    },
  });

  const announcementsQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.announcements(scope.libraryId, scope.branchId, scope.userId, announcementsPage, announcementsLimit),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await fetchManagerHelpSupportAnnouncements({ page: announcementsPage, limit: announcementsLimit });
      if (!res.success) {
        logger.warn('Help support announcements fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new HelpSupportApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return { items: res.data, meta: res.meta };
    },
  });

  const systemStatusQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.systemStatus(scope.libraryId, scope.branchId, scope.userId),
    queryFn: async () => {
      const res = await fetchManagerHelpSupportSystemStatus();
      if (!res.success) {
        logger.warn('Help support system status fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new HelpSupportApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  useEffect(() => {
    if (!ticketsQuery.isError) return;
    const e = ticketsQuery.error instanceof HelpSupportApiError ? ticketsQuery.error : undefined;
    const fallback = tErrors(resolveHelpSupportErrorKey(e?.statusCode, e?.errorCode));
    toast.error(resolveSafeHelpSupportErrorMessage(e?.message, e?.statusCode, e?.errorCode, fallback), { id: 'help-support-tickets-error' });
  }, [ticketsQuery.isError, ticketsQuery.error, tErrors]);

  useEffect(() => {
    if (!announcementsQuery.isError) return;
    const e = announcementsQuery.error instanceof HelpSupportApiError ? announcementsQuery.error : undefined;
    const fallback = tErrors(resolveHelpSupportErrorKey(e?.statusCode, e?.errorCode));
    toast.error(resolveSafeHelpSupportErrorMessage(e?.message, e?.statusCode, e?.errorCode, fallback), { id: 'help-support-announcements-error' });
  }, [announcementsQuery.isError, announcementsQuery.error, tErrors]);

  return {
    activeTab, setActiveTab,
    ticketTab, setTicketTab,
    myTickets: ticketsQuery.data?.items ?? [],
    serverMeta: ticketsQuery.data?.meta,
    serverPage, setServerPage, serverLimit,
    announcements: announcementsQuery.data?.items ?? [],
    announcementsMeta: announcementsQuery.data?.meta,
    announcementsPage, setAnnouncementsPage, announcementsLimit,
    systemStatus: systemStatusQuery.data ?? null,
    isSystemStatusError: systemStatusQuery.isError,
    isLoading: ticketsQuery.isPending || announcementsQuery.isPending,
    isError: ticketsQuery.isError || announcementsQuery.isError,
    error: ticketsQuery.error ?? announcementsQuery.error,
    refetch: () => Promise.all([ticketsQuery.refetch(), announcementsQuery.refetch(), systemStatusQuery.refetch()]),
  };
}
