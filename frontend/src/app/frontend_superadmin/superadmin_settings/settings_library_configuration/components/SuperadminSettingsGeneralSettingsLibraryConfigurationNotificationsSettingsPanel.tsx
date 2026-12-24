'use client';
// RESPONSIBILITY: Render notification channel configuration controls persisted via library configuration settings.
// FLOW: PageClient -> NotificationsSettingsPanel -> Hook form mutations & test-connection API

import { useTranslations } from 'next-intl';
import { CheckCircle2, Save } from 'lucide-react';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCard as Card } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCard';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardHeader as CardHeader } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardHeader';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardTitle as CardTitle } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardTitle';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardDescription as CardDescription } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardDescription';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardContent as CardContent } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardContent';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardFooter as CardFooter } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardFooter';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationButton as Button } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationButton';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationInput as Input } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationInput';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationLabel as Label } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationLabel';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationSwitch as Switch } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationSwitch';
import type { SuperadminSystemNotificationsSettingsPanelProps } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/types/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanelComponentTypes';

export default function SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel({
  notificationsEnabled,
  notificationChannel,
  notificationSenderId,
  onToggleNotifications,
  onChannelChange,
  onSenderIdChange,
  isSaving = false,
  onSave,
  onTestConnection,
  isTestingConnection = false,
  lastConnectionResult = null,
}: SuperadminSystemNotificationsSettingsPanelProps) {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tCopy('COPY.NOTIFICATIONS')}</CardTitle>
        <CardDescription>
          Configure default platform alert delivery channel and sender identity persisted to PostgreSQL.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
          <div>
            <p id="enable-notifications-label" className="text-sm font-medium text-text-primary">
              Enable Default Automated Notifications
            </p>
            <p className="text-xs text-text-secondary">
              Controls payment reminders, attendance alerts, and overdue fee notices for newly provisioned libraries.
            </p>
          </div>
          <Switch
            id="enable-notifications"
            aria-labelledby="enable-notifications-label"
            checked={notificationsEnabled}
            onCheckedChange={onToggleNotifications}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="notification-channel">Default Delivery Channel</Label>
            <select
              id="notification-channel"
              name="notificationChannel"
              value={notificationChannel}
              onChange={(e) => onChannelChange(e.target.value as 'EMAIL' | 'SMS' | 'WHATSAPP')}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-border-focus"
            >
              <option value="EMAIL">Email (SMTP / SES)</option>
              <option value="SMS">SMS Gateway</option>
              <option value="WHATSAPP">WhatsApp Business</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notification-sender-id">Default Sender ID / Label</Label>
            <Input
              id="notification-sender-id"
              name="notificationSenderId"
              value={notificationSenderId}
              onChange={(e) => onSenderIdChange(e.target.value)}
              placeholder="e.g. LibraryOS Alerts"
              maxLength={120}
              data-testid="superadmin_settings_library_configuration-notification-sender"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            id="test-connection-btn"
            variant="ghost"
            disabled={isTestingConnection}
            onClick={onTestConnection}
            data-testid="superadmin_settings_library_configuration-test-connection-btn"
          >
            {isTestingConnection ? 'Checking Readiness...' : 'Test Connection'}
          </Button>
          {lastConnectionResult && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-primary">
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>
                {lastConnectionResult.connected
                  ? `Ready (${lastConnectionResult.channel})`
                  : 'Channel currently disabled'}
              </span>
            </span>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button
          id="save-notifications-btn"
          onClick={onSave}
          disabled={isSaving}
          variant="primary"
          data-testid="superadmin_settings_library_configuration-save-notifications-btn"
        >
          <Save size={16} aria-hidden="true" />{' '}
          {isSaving ? 'Saving...' : tCopy('COPY.SAVE_SETTINGS')}
        </Button>
      </CardFooter>
    </Card>
  );
}
