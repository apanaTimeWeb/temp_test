// RESPONSIBILITY: Define component props for NotificationsSettingsPanel.
// FLOW: PageClient -> NotificationsSettingsPanel

import type { NotificationConnectionStatusDto } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';

export interface SuperadminSystemNotificationsSettingsPanelProps {
  readonly notificationsEnabled: boolean;
  readonly notificationChannel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly notificationSenderId: string;
  readonly onToggleNotifications: (enabled: boolean) => void;
  readonly onChannelChange: (channel: 'EMAIL' | 'SMS' | 'WHATSAPP') => void;
  readonly onSenderIdChange: (senderId: string) => void;
  readonly isSaving?: boolean;
  readonly onSave: () => void;
  readonly onTestConnection?: () => void;
  readonly isTestingConnection?: boolean;
  readonly lastConnectionResult?: NotificationConnectionStatusDto | null;
}
