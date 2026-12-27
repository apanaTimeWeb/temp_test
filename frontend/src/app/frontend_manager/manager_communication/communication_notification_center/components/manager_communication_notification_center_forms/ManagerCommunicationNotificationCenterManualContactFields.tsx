'use client';
// RESPONSIBILITY: Optional manual phone/email override inputs and contact-availability hints for Compose form.

import type { ManagerCommunicationNotificationCenterNotificationDraft } from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterNotificationDraftSchema';
import type {
  ManagerCommunicationNotificationCenterMemberOption,
  NotificationCenterChannel,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { AlertCircle, Mail, Phone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

interface ManagerCommunicationNotificationCenterManualContactFieldsProps {
  selectedChannel: NotificationCenterChannel;
  recipientValue: string;
  selectedMember?: ManagerCommunicationNotificationCenterMemberOption;
  register: UseFormRegister<ManagerCommunicationNotificationCenterNotificationDraft>;
  errors: FieldErrors<ManagerCommunicationNotificationCenterNotificationDraft>;
}

export function ManagerCommunicationNotificationCenterManualContactFields({
  selectedChannel,
  recipientValue,
  selectedMember,
  register,
  errors,
}: ManagerCommunicationNotificationCenterManualContactFieldsProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  if (recipientValue === 'ALL_STUDENTS') return null;

  const isEmailChannel = selectedChannel === 'Email';
  const missingPhone = Boolean(selectedMember && selectedMember.hasPhone === false);
  const missingEmail = Boolean(selectedMember && selectedMember.hasEmail === false);

  return (
    <div className="space-y-2">
      {isEmailChannel ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="manager-notification-recipient-email" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
            <span className="w-5 h-5 rounded-md bg-info-bg border border-info text-info-text flex items-center justify-center shrink-0">
              <Mail size={12} aria-hidden="true" />
            </span>
            <span>{tUi('manual_email_label')}</span>
          </label>
          <input
            id="manager-notification-recipient-email"
            type="email"
            maxLength={254}
            placeholder={selectedMember?.email ? selectedMember.email : tUi('manual_email_placeholder')}
            className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs sm:text-sm"
            {...register('recipientEmail')}
            aria-invalid={Boolean(errors.recipientEmail)}
            aria-describedby={errors.recipientEmail ? 'manager-notification-recipientEmail-error' : undefined}
          />
          {missingEmail && (
            <p className="text-xs text-warning-text flex items-center gap-1.5" role="status">
              <AlertCircle size={12} aria-hidden="true" />
              <span>{tUi('member_missing_email_hint')}</span>
            </p>
          )}
          {errors.recipientEmail && (
            <p id="manager-notification-recipientEmail-error" className="text-xs text-danger-text" role="alert">
              {tUi('validation_field_invalid')}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="manager-notification-recipient-phone" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
            <span className="w-5 h-5 rounded-md bg-success-bg border border-success text-success-text flex items-center justify-center shrink-0">
              <Phone size={12} aria-hidden="true" />
            </span>
            <span>{tUi('manual_phone_label')}</span>
          </label>
          <input
            id="manager-notification-recipient-phone"
            type="tel"
            maxLength={32}
            placeholder={selectedMember?.phone ? selectedMember.phone : tUi('manual_phone_placeholder')}
            className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs sm:text-sm"
            {...register('recipientPhone')}
            aria-invalid={Boolean(errors.recipientPhone)}
            aria-describedby={errors.recipientPhone ? 'manager-notification-recipientPhone-error' : undefined}
          />
          {missingPhone && (
            <p className="text-xs text-warning-text flex items-center gap-1.5" role="status">
              <AlertCircle size={12} aria-hidden="true" />
              <span>{tUi('member_missing_phone_hint')}</span>
            </p>
          )}
          {errors.recipientPhone && (
            <p id="manager-notification-recipientPhone-error" className="text-xs text-danger-text" role="alert">
              {tUi('validation_field_invalid')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
