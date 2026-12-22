import {
  fetchManagerHelpSupportAnnouncements,
  fetchManagerHelpSupportSystemStatus,
  fetchManagerHelpSupportTickets,
} from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import { MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.query_keys';
import type {
  ManagerSettingsHelpSupportDocumentationCategory,
  ManagerSettingsHelpSupportTabName,
  ManagerSettingsHelpSupportTicketTab,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import {
  HelpSupportApiError,
  resolveHelpSupportErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportFormatting';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: settings_help_support page -> this hook (TanStack Query v5) -> settings_help_support.api -> backend. */
export function useManagerHelpSupportPageState(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_help_support.errors');
  const [activeTab, setActiveTab] = useState<ManagerSettingsHelpSupportTabName>('Support Tickets');
  const [ticketTab, setTicketTab] = useState<ManagerSettingsHelpSupportTicketTab>('My Tickets');
  const [documentationQuery, setDocumentationQuery] = useState('');
  const [debouncedDocumentationQuery, setDebouncedDocumentationQuery] = useState(documentationQuery);
  const [documentationCategory, setDocumentationCategory] =
    useState<ManagerSettingsHelpSupportDocumentationCategory>('All');

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedDocumentationQuery(documentationQuery), 300);
    return () => clearTimeout(timeout);
  }, [documentationQuery]);

  const ticketsQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.tickets(libraryId),
    queryFn: async () => {
      const res = await fetchManagerHelpSupportTickets();
      if (!res.success) {
        logger.warn('Help support tickets fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new HelpSupportApiError('Failed to load support tickets', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  const announcementsQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.announcements(libraryId),
    queryFn: async () => {
      const res = await fetchManagerHelpSupportAnnouncements();
      if (!res.success) {
        logger.warn('Help support announcements fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new HelpSupportApiError('Failed to load announcements', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  const systemStatusQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.systemStatus(libraryId),
    queryFn: async () => {
      const res = await fetchManagerHelpSupportSystemStatus();
      return res.success ? res.data : null;
    },
  });

  useEffect(() => {
    if (!ticketsQuery.isError) return;
    const e = ticketsQuery.error instanceof HelpSupportApiError ? ticketsQuery.error : undefined;
    toast.error(tErrors(resolveHelpSupportErrorKey(e?.statusCode, e?.errorCode)), { id: 'help-support-tickets-error' });
  }, [ticketsQuery.isError, ticketsQuery.error, tErrors]);

  useEffect(() => {
    if (!announcementsQuery.isError) return;
    const e = announcementsQuery.error instanceof HelpSupportApiError ? announcementsQuery.error : undefined;
    toast.error(tErrors(resolveHelpSupportErrorKey(e?.statusCode, e?.errorCode)), { id: 'help-support-announcements-error' });
  }, [announcementsQuery.isError, announcementsQuery.error, tErrors]);

  return {
    activeTab,
    setActiveTab,
    ticketTab,
    setTicketTab,
    documentationQuery,
    setDocumentationQuery,
    debouncedDocumentationQuery,
    documentationCategory,
    setDocumentationCategory,
    myTickets: ticketsQuery.data ?? [],
    announcements: announcementsQuery.data ?? [],
    systemStatus: systemStatusQuery.data ?? null,
    isLoading: ticketsQuery.isPending || announcementsQuery.isPending,
    isError: ticketsQuery.isError || announcementsQuery.isError,
    refetch: () =>
      Promise.all([
        ticketsQuery.refetch(),
        announcementsQuery.refetch(),
        systemStatusQuery.refetch(),
      ]),
  };
}
