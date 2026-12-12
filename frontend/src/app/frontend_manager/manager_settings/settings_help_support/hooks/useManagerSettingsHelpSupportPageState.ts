import {
  fetchManagerHelpSupportAnnouncements,
  fetchManagerHelpSupportTickets,
} from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import {
  MANAGER_HELP_SUPPORT_SAMPLE_ANNOUNCEMENTS,
  MANAGER_HELP_SUPPORT_SAMPLE_DOCUMENTATION_ARTICLES,
  MANAGER_HELP_SUPPORT_SAMPLE_TICKETS,
} from '@/app/frontend_manager/manager_settings/settings_help_support/hooks/ManagerSettingsHelpSupportDemoRepository';
import type {
  ManagerSettingsHelpSupportDocumentationCategory,
  ManagerSettingsHelpSupportTabName,
  ManagerSettingsHelpSupportTicketTab,
} from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

function extractRows<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: T[] }).items;
  }
  return [];
}

/** Keeps help-center tab, ticket tab, and documentation filter state inside the owning module. */
export function useManagerHelpSupportPageState() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [activeTab, setActiveTab] = useState<ManagerSettingsHelpSupportTabName>('Support Tickets');
  const [ticketTab, setTicketTab] = useState<ManagerSettingsHelpSupportTicketTab>('My Tickets');
  const [documentationQuery, setDocumentationQuery] = useState('');
  const [debouncedDocumentationQuery, setDebouncedDocumentationQuery] = useState(documentationQuery);
  const [liveTickets, setLiveTickets] = useState<typeof MANAGER_HELP_SUPPORT_SAMPLE_TICKETS>([]);
  const [liveAnnouncements, setLiveAnnouncements] = useState<typeof MANAGER_HELP_SUPPORT_SAMPLE_ANNOUNCEMENTS>([]);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedDocumentationQuery(documentationQuery), 300);
    return () => clearTimeout(timeout);
  }, [documentationQuery]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void Promise.all([
      fetchManagerHelpSupportTickets().catch((err: unknown) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load support tickets', { id: 'help-support-tickets-error' });
        }
        return null;
      }),
      fetchManagerHelpSupportAnnouncements().catch((err: unknown) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load announcements', { id: 'help-support-announcements-error' });
        }
        return null;
      }),
    ]).then(([tRes, aRes]) => {
      if (!active) return;
      if (tRes && !tRes.success) {
        toast.error(tRes.error || 'Failed to load support tickets', { id: 'help-support-tickets-error' });
      } else if (tRes && tRes.success) {
        setLiveTickets(extractRows(tRes.data));
      }
      if (aRes && !aRes.success) {
        toast.error(aRes.error || 'Failed to load announcements', { id: 'help-support-announcements-error' });
      } else if (aRes && aRes.success) {
        setLiveAnnouncements(extractRows(aRes.data));
      }
    });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const [documentationCategory, setDocumentationCategory] = useState<ManagerSettingsHelpSupportDocumentationCategory>('All');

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
    myTickets: isDemoMode ? MANAGER_HELP_SUPPORT_SAMPLE_TICKETS.map((ticket) => ({ ...ticket })) : liveTickets,
    documentationArticles: MANAGER_HELP_SUPPORT_SAMPLE_DOCUMENTATION_ARTICLES.map((article) => ({ ...article })),
    announcements: isDemoMode ? MANAGER_HELP_SUPPORT_SAMPLE_ANNOUNCEMENTS.map((announcement) => ({ ...announcement })) : liveAnnouncements,
  };
}
