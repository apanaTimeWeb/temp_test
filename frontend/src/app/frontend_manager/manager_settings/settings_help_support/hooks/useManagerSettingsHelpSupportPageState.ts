import { MANAGER_HELP_SUPPORT_SAMPLE_ANNOUNCEMENTS,MANAGER_HELP_SUPPORT_SAMPLE_DOCUMENTATION_ARTICLES,MANAGER_HELP_SUPPORT_SAMPLE_TICKETS } from '@/app/frontend_manager/manager_settings/settings_help_support/hooks/ManagerSettingsHelpSupportDemoRepository';
import type { ManagerSettingsHelpSupportDocumentationCategory,ManagerSettingsHelpSupportTabName,ManagerSettingsHelpSupportTicketTab } from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import {
  fetchManagerHelpSupportAnnouncements,
  fetchManagerHelpSupportTickets,
} from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect,useState } from 'react';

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
      fetchManagerHelpSupportTickets().catch(() => null),
      fetchManagerHelpSupportAnnouncements().catch(() => null),
    ]).then(([tRes, aRes]) => {
      if (!active) return;
      if (tRes && tRes.success) {
        const rows = Array.isArray(tRes.data)
          ? tRes.data
          : tRes.data && typeof tRes.data === 'object' && Array.isArray((tRes.data as { items?: unknown }).items)
            ? ((tRes.data as { items: unknown[] }).items)
            : [];
        setLiveTickets(rows as typeof MANAGER_HELP_SUPPORT_SAMPLE_TICKETS);
      }
      if (aRes && aRes.success) {
        const rows = Array.isArray(aRes.data)
          ? aRes.data
          : aRes.data && typeof aRes.data === 'object' && Array.isArray((aRes.data as { items?: unknown }).items)
            ? ((aRes.data as { items: unknown[] }).items)
            : [];
        setLiveAnnouncements(rows as typeof MANAGER_HELP_SUPPORT_SAMPLE_ANNOUNCEMENTS);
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
