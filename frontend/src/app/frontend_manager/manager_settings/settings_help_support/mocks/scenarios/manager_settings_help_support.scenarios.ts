import type {
  ManagerSettingsHelpSupportAnnouncement,
  ManagerSettingsHelpSupportTicket,
} from '../../types/ManagerSettingsHelpSupportTypes';

export const MANAGER_SETTINGS_HELP_SUPPORT_SCENARIOS = {
  tickets: [
    {
      id: 'TKT-101',
      subject: 'Biometric scanner sync delay',
      category: 'Hardware',
      priority: 'High',
      status: 'Open',
      date: '2026-04-01',
    },
  ] satisfies ManagerSettingsHelpSupportTicket[],
  announcements: [
    {
      id: 'ANN-01',
      tagKey: 'maintenance_tag',
      colorClass: 'bg-info-bg text-info-text',
      date: '2026-04-05',
      titleKey: 'maintenance_title',
      descriptionKey: 'maintenance_desc',
    },
  ] satisfies ManagerSettingsHelpSupportAnnouncement[],
} as const;
