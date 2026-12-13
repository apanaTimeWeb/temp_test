'use client';
// RESPONSIBILITY: Category, priority and multi-channel selection (Email, SMS, WhatsApp) for notification compose in Cyber-Luxury styling.
// FLOW: ComposeModal -> ComposeChannelSelector -> form update.

import { Mail, MessageSquare, PhoneCall } from 'lucide-react';
import type { UseFormRegister } from 'react-hook-form';
import type { DispatchNotificationSchema } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/schemas/SuperadminCommunicationNotificationCenterSchemas';
import type {
  NotificationCategory,
  NotificationChannel,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

interface ComposeChannelSelectorProps {
  selectedChannels: NotificationChannel[];
  onChannelToggle: (ch: NotificationChannel) => void;
  onCategoryChange: (cat: NotificationCategory) => void;
  register: UseFormRegister<DispatchNotificationSchema>;
  channelsError?: string;
}

export function SuperadminCommunicationNotificationCenterComposeChannelSelector({
  selectedChannels,
  onChannelToggle,
  onCategoryChange,
  register,
  channelsError,
}: ComposeChannelSelectorProps) {
  return (
    <div className="space-y-4">
      {/* Category / Template Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-text-secondary">Notification Category</label>
          <select
            {...register('category')}
            onChange={(e) => onCategoryChange(e.target.value as NotificationCategory)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
          >
            <option value="ADMIN_INVITATION">Admin Invitations</option>
            <option value="WELCOME_MESSAGE">Welcome Message</option>
            <option value="SUBSCRIPTION_EXPIRY_REMINDER">Subscription Expiry Reminder</option>
            <option value="PAYMENT_REMINDER">Payment Reminder</option>
            <option value="FAILED_PAYMENT_NOTIFICATION">Failed Payment Notification</option>
            <option value="BRANCH_CREATION_CONFIRMATION">Branch Creation Confirmation</option>
            <option value="MAINTENANCE_ALERT">Maintenance Alert</option>
            <option value="SYSTEM_OUTAGE_NOTIFICATION">System Outage Notification</option>
            <option value="SECURITY_ALERT">Security Alert</option>
            <option value="PRODUCT_ANNOUNCEMENT">Product Announcements</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-text-secondary">Urgency Priority</label>
          <select
            {...register('priority')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
          >
            <option value="NORMAL">Normal Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="URGENT">Urgent (Immediate Push)</option>
            <option value="LOW">Low Priority</option>
          </select>
        </div>
      </div>

      {/* Delivery Channels */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-text-secondary flex items-center justify-between">
          <span>Active Transmission Channels</span>
          <span className="text-xs text-text-secondary font-normal">Select at least one</span>
        </label>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onChannelToggle('EMAIL')}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer motion-safe:transition-all ${
              selectedChannels.includes('EMAIL')
                ? 'bg-info-bg text-info-text border-border-focus shadow-xs'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover'
            }`}
          >
            <Mail className="w-4 h-4 text-info-text" />
            <span>Email</span>
          </button>

          <button
            type="button"
            onClick={() => onChannelToggle('SMS')}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer motion-safe:transition-all ${
              selectedChannels.includes('SMS')
                ? 'bg-success-bg text-success-text border-border-focus shadow-xs'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-success-text" />
            <span>SMS</span>
          </button>

          <button
            type="button"
            onClick={() => onChannelToggle('WHATSAPP')}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer motion-safe:transition-all ${
              selectedChannels.includes('WHATSAPP')
                ? 'bg-primary-subtle text-primary-text border-border-focus shadow-xs'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover'
            }`}
          >
            <PhoneCall className="w-4 h-4 text-primary-text" />
            <span>WhatsApp</span>
          </button>
        </div>
        {channelsError && (
          <p className="text-xs text-danger-text font-semibold" role="alert">{channelsError}</p>
        )}
      </div>
    </div>
  );
}
