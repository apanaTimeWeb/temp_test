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
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: settings_help_support page -> this hook (TanStack Query v5) -> settings_help_support.api -> backend. */
export function useManagerHelpSupportPageState(libraryId?: string) {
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
        throw new Error(res.message || 'Failed to load support tickets');
      }
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const announcementsQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.announcements(libraryId),
    queryFn: async () => {
      const res = await fetchManagerHelpSupportAnnouncements();
      if (!res.success) {
        throw new Error(res.message || 'Failed to load announcements');
      }
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const systemStatusQuery = useQuery({
    queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.systemStatus(libraryId),
    queryFn: async () => {
      const res = await fetchManagerHelpSupportSystemStatus();
      return res.success ? res.data : null;
    },
  });

  useEffect(() => {
    if (ticketsQuery.isError && ticketsQuery.error) {
      toast.error(
        ticketsQuery.error instanceof Error
          ? ticketsQuery.error.message
          : 'Failed to load support tickets',
        { id: 'help-support-tickets-error' },
      );
    }
  }, [ticketsQuery.isError, ticketsQuery.error]);

  useEffect(() => {
    if (announcementsQuery.isError && announcementsQuery.error) {
      toast.error(
        announcementsQuery.error instanceof Error
          ? announcementsQuery.error.message
          : 'Failed to load announcements',
        { id: 'help-support-announcements-error' },
      );
    }
  }, [announcementsQuery.isError, announcementsQuery.error]);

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
