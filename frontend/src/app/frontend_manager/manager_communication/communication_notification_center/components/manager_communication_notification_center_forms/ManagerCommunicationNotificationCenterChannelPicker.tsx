'use client';
// RESPONSIBILITY: Accessible localized 3-card delivery channel picker (WhatsApp, SMS, Email).

import '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_styles/ManagerCommunicationNotificationCenterManager_notification_center.css';
import type { NotificationCenterChannel } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { Check, Mail, MessageSquare, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';

export const NOTIFICATION_CHANNELS: ReadonlyArray<{
  id: NotificationCenterChannel;
  labelKey: string;
  subtitleKey: string;
  badgeKey: string;
  icon: typeof Smartphone;
  activeGlowClass: string;
  activeBox: string;
  activeIcon: string;
  badgeColor: string;
}> = [
  {
    id: 'WhatsApp',
    labelKey: 'whatsapp',
    subtitleKey: 'channel_whatsapp_subtitle',
    badgeKey: 'channel_whatsapp_badge',
    icon: Smartphone,
    activeGlowClass: 'mnc-channel--emerald',
    activeBox: 'border-success font-bold',
    activeIcon: 'text-success-text',
    badgeColor: 'bg-success-bg text-success-text border-success',
  },
  {
    id: 'SMS',
    labelKey: 'sms',
    subtitleKey: 'channel_sms_subtitle',
    badgeKey: 'channel_sms_badge',
    icon: MessageSquare,
    activeGlowClass: 'mnc-channel--amber',
    activeBox: 'border-warning font-bold',
    activeIcon: 'text-warning-text',
    badgeColor: 'bg-warning-bg text-warning-text border-warning',
  },
  {
    id: 'Email',
    labelKey: 'email',
    subtitleKey: 'channel_email_subtitle',
    badgeKey: 'channel_email_badge',
    icon: Mail,
    activeGlowClass: 'mnc-channel--sky',
    activeBox: 'border-info font-bold',
    activeIcon: 'text-info-text',
    badgeColor: 'bg-info-bg text-info-text border-info',
  },
];

interface ManagerCommunicationNotificationCenterChannelPickerProps {
  selectedChannel: string;
  onSelectChannel: (channel: NotificationCenterChannel) => void;
}

export function ManagerCommunicationNotificationCenterChannelPicker({
  selectedChannel,
  onSelectChannel,
}: ManagerCommunicationNotificationCenterChannelPickerProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="manager-notification-channel"
          className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary"
        >
          <span className="w-5 h-5 rounded-md bg-success-bg border border-success text-success-text flex items-center justify-center shrink-0">
            <Smartphone size={12} aria-hidden="true" />
          </span>
          <span>{tUi('message_channel')}</span>
          <span className="text-danger-text font-bold" aria-hidden="true">*</span>
        </label>
        <span className="text-xs text-text-secondary">{tUi('channel_picker_hint')}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {NOTIFICATION_CHANNELS.map((ch) => {
          const isSelected = selectedChannel === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChannel(ch.id)}
              aria-pressed={isSelected}
              className={`relative flex min-h-11 flex-col p-3.5 rounded-2xl border text-left cursor-pointer motion-safe:transition-colors ${
                isSelected
                  ? `${ch.activeGlowClass} ${ch.activeBox}`
                  : 'bg-card border-border text-text-secondary hover:border-border-focus hover:bg-surface-hover hover:text-text-primary'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ch.icon
                    size={17}
                    aria-hidden="true"
                    className={isSelected ? ch.activeIcon : 'text-text-secondary'}
                  />
                  <span className="font-bold text-xs sm:text-sm text-text-primary">
                    {tUi(ch.labelKey)}
                  </span>
                </div>
                {isSelected ? (
                  <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                    <Check size={11} aria-hidden="true" />
                  </span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-border shrink-0" aria-hidden="true" />
                )}
              </div>
              <p className="text-xs text-text-secondary leading-snug">{tUi(ch.subtitleKey)}</p>
              <span
                className={`mt-2 self-start text-xs font-bold px-2 py-0.5 rounded-md border ${
                  isSelected ? ch.badgeColor : 'bg-surface border-border text-text-secondary'
                }`}
              >
                {tUi(ch.badgeKey)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
