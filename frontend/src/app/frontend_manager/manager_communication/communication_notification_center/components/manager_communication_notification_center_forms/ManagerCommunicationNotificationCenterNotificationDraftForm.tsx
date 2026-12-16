'use client';

import { ManagerCommunicationNotificationCenterChannelPicker } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterChannelPicker';
import {
  ManagerCommunicationNotificationCenterQuickTemplates,
  type NotificationQuickTemplate,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterQuickTemplates';
import { ManagerCommunicationNotificationCenterFlyerModal } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerModal';
import {
  useManagerNotificationMemberOptions,
  useManagerNotificationQuickTemplates,
  useManagerSendNotificationMutation,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData';
import {
  managerCommunicationNotificationDraftSchema,
  type ManagerCommunicationNotificationCenterNotificationDraft,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterNotificationDraftSchema';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Layers, MessageSquare, Printer, RotateCcw, Send, Smartphone, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

export function ManagerCommunicationNotificationCenterNotificationDraftForm() {
  const tManagerUi = useTranslations('manager.manager_notification_center.ui');
  const membersSource = useManagerNotificationMemberOptions();
  const { templates: rawQuickTemplates, isLoading: isTemplatesLoading } = useManagerNotificationQuickTemplates();
  const sendMutation = useManagerSendNotificationMutation();

  const quickTemplates = useMemo<NotificationQuickTemplate[]>(
    () =>
      rawQuickTemplates.map((row) => {
        const lowerCat = (row.category ?? '').toLowerCase();
        const type: NotificationQuickTemplate['type'] = lowerCat.includes('due') || lowerCat.includes('fee')
          ? 'Due reminder'
          : lowerCat.includes('renew') || lowerCat.includes('expiry')
            ? 'Membership expiry reminder'
            : 'Manual member notification';
        const iconKey: NotificationQuickTemplate['iconKey'] = type === 'Due reminder'
          ? 'fee'
          : type === 'Membership expiry reminder'
            ? 'renewal'
            : 'announcement';
        const badgeStyle = type === 'Due reminder'
          ? 'hover:border-warning hover:bg-warning-bg text-warning'
          : type === 'Membership expiry reminder'
            ? 'hover:border-success hover:bg-success-bg text-success'
            : 'hover:border-info hover:bg-info-bg text-info';
        return {
          id: row.id,
          name: row.title,
          iconKey,
          type,
          channel: 'WhatsApp',
          text: row.body,
          badgeStyle,
        };
      }),
    [rawQuickTemplates],
  );
  const [draftFeedback, setDraftFeedback] = useState<string | null>(null);
  const [isFlyerOpen, setIsFlyerOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors: notificationErrors },
  } = useForm<ManagerCommunicationNotificationCenterNotificationDraft>({
    resolver: zodResolver(managerCommunicationNotificationDraftSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { recipient: '', type: 'Manual member notification', channel: 'Email', message: '' },
  });

  const selectedNotificationChannel = useWatch({ control, name: 'channel' });
  const recipientValue = watch('recipient');
  const messageValue = watch('message') || '';

  const handleApplyTemplate = (tmpl: NotificationQuickTemplate) => {
    setValue('type', tmpl.type, { shouldValidate: true, shouldDirty: true });
    setValue('channel', tmpl.channel, { shouldValidate: true, shouldDirty: true });
    setValue('message', tmpl.text, { shouldValidate: true, shouldDirty: true });
    toast.success(`Applied template: "${tmpl.name}"`, { id: 'manager-notif-draft-template' });
  };

  const handleClearForm = () => {
    reset({ recipient: '', type: 'Manual member notification', channel: 'Email', message: '' });
    toast.info('Form cleared', { id: 'manager-notif-draft-clear' });
  };

  const recipientOptions: ComboboxOption[] = useMemo(
    () => [
      {
        value: 'ALL_STUDENTS',
        label: '📢 All Active Students (Broadcast Announcement)',
        subLabel: 'Sends notification to all enrolled active library members',
        badge: 'Broadcast',
      },
      ...membersSource.map((s) => ({
        value: s.id,
        label: `${s.name} (${s.id})`,
        subLabel: s.seat ? `Seat ${s.seat} · ${s.phone}` : s.phone,
        badge: s.status,
      })),
    ],
    [membersSource],
  );

  const draftTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current); }, []);

  const onValidateNotificationDraft = handleSubmit(async (data) => {
    try {
      await sendMutation.mutateAsync({
        recipient: data.recipient,
        type: data.type,
        channel: data.channel,
        message: data.message,
      });
    } catch {
      return;
    }
    toast.success(`Notification dispatched successfully to ${data.recipient} via ${data.channel}!`, { id: 'manager-notif-draft-submit' });
    setDraftFeedback(`Notification saved & queued for ${data.recipient} via ${data.channel}.`);
    reset({ recipient: '', type: 'Manual member notification', channel: 'Email', message: '' });
    if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => { setDraftFeedback(null); draftTimerRef.current = null; }, 5000);
  });

  const notificationFieldError = (field: Extract<keyof ManagerCommunicationNotificationCenterNotificationDraft, string>) =>
    notificationErrors[field] ? (
      <p id={`manager-notification-${field}-error`} className="text-xs text-danger mt-1" role="alert">{tManagerUi('validation_field_invalid')}</p>
    ) : null;

  return (
    <div className="motion-safe:transition-all motion-safe:duration-base max-w-3xl">
      <div className="pb-4 border-b border-border mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-text-primary">{tManagerUi('send_member_notification')}</h2>
        <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
          {tManagerUi('manually_trigger_alerts_or_custom_messages_to_specific_l_3244a3')}
        </p>
      </div>

      {draftFeedback && (
        <div
          className="mb-5 rounded-xl border border-success bg-success-bg p-3.5 text-xs sm:text-sm text-success flex items-center gap-2.5 font-semibold motion-safe:animate-fade-in"
          role="status"
          aria-live="polite"
          data-testid="manager-communication-notification-draft-feedback"
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{draftFeedback}</span>
        </div>
      )}

      <form onSubmit={onValidateNotificationDraft} noValidate className="space-y-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="manager-notification-recipient" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
            <span className="w-5 h-5 rounded-md bg-primary-soft border border-primary text-text-primary flex items-center justify-center shrink-0">
              <User size={12} />
            </span>
            <span>{tManagerUi('recipient_member_id_or_name')}</span>
            <span className="text-danger font-bold">*</span>
          </label>
          <SearchableCombobox
            options={recipientOptions}
            value={recipientOptions.find((o) => o.label === recipientValue || o.value === recipientValue)?.value}
            onChange={(val) => {
              const matched = recipientOptions.find((o) => o.value === val);
              setValue('recipient', matched ? matched.label : val, { shouldDirty: true, shouldValidate: true });
            }}
            placeholder="Search student by name or Smart ID, or choose Broadcast..."
            searchPlaceholder="Type student name or ID..."
            aria-label="Select notification recipient"
          />
          {notificationFieldError('recipient')}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="manager-notification-type" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
            <span className="w-5 h-5 rounded-md bg-warning-bg border border-warning text-warning flex items-center justify-center shrink-0">
              <Layers size={12} />
            </span>
            <span>{tManagerUi('message_type')}</span>
            <span className="text-danger font-bold">*</span>
          </label>
          <select
            id="manager-notification-type"
            className="mgr-select h-11 text-xs sm:text-sm font-medium rounded-xl bg-surface border border-border focus:border-primary px-3.5"
            {...register('type')}
            aria-invalid={Boolean(notificationErrors.type)}
            aria-describedby={notificationErrors.type ? 'manager-notification-type-error' : undefined}
          >
            <option value="Due reminder">🪙 {tManagerUi('due_reminder')}</option>
            <option value="Overdue reminder">⚠️ {tManagerUi('overdue_reminder')}</option>
            <option value="Reservation ready">🪑 {tManagerUi('reservation_ready')}</option>
            <option value="Membership expiry reminder">🔄 {tManagerUi('membership_expiry_reminder')}</option>
            <option value="Manual member notification">💬 {tManagerUi('manual_member_notification')}</option>
          </select>
          {notificationFieldError('type')}
        </div>

        <ManagerCommunicationNotificationCenterChannelPicker
          selectedChannel={selectedNotificationChannel}
          onSelectChannel={(ch) => setValue('channel', ch, { shouldValidate: true, shouldDirty: true })}
        />

        <select id="manager-notification-channel" className="sr-only" tabIndex={-1} aria-hidden="true" {...register('channel')}>
          <option value="Email">Email</option>
          <option value="SMS">SMS</option>
          <option value="WhatsApp">WhatsApp</option>
        </select>
        {notificationFieldError('channel')}

        {selectedNotificationChannel === 'WhatsApp' && (
          <div className="p-3.5 bg-success-bg border border-success rounded-xl flex gap-3 text-success text-xs sm:text-sm">
            <Smartphone size={16} className="shrink-0 mt-0.5 text-success" aria-hidden="true" />
            <p className="leading-relaxed">
              WhatsApp dispatch will use the verified student mobile number with instant two-way delivery report.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label htmlFor="manager-notification-message" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
              <span className="w-5 h-5 rounded-md bg-info-bg border border-info text-info flex items-center justify-center shrink-0">
                <MessageSquare size={12} />
              </span>
              <span>{tManagerUi('message_content')}</span>
              <span className="text-danger font-bold">*</span>
            </label>
            <span className="text-xs text-text-secondary font-mono">{messageValue.length} / 1000 characters</span>
          </div>

          <ManagerCommunicationNotificationCenterQuickTemplates
            templates={quickTemplates}
            isLoading={isTemplatesLoading}
            onApplyTemplate={handleApplyTemplate}
          />

          <textarea
            id="manager-notification-message"
            required
            rows={5}
            className="mgr-input resize-none py-3 px-3.5 text-xs sm:text-sm leading-relaxed rounded-xl bg-surface border border-border focus:border-primary"
            placeholder={tManagerUi('type_your_message_here')}
            maxLength={1000}
            {...register('message')}
            aria-invalid={Boolean(notificationErrors.message)}
            aria-describedby={notificationErrors.message ? 'manager-notification-message-error' : undefined}
          />
          {notificationFieldError('message')}
        </div>

        <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleClearForm}
              className="mgr-btn-outline inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold h-11 px-4 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-all cursor-pointer flex-1 sm:flex-initial"
            >
              <RotateCcw size={14} />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFlyerOpen(true)}
              className="mgr-btn-outline inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold h-11 px-4 rounded-xl border border-warning bg-warning-bg hover:bg-warning-bg text-warning motion-safe:transition-all cursor-pointer flex-1 sm:flex-initial"
              title="Convert this draft into an official printable A4 noticeboard flyer"
            >
              <Printer size={14} className="text-warning" />
              <span>Print as A4 Flyer</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={sendMutation.isPending}
            className="mgr-btn-primary inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold h-11 px-8 rounded-xl shadow-md cursor-pointer motion-safe:transition-all w-full sm:w-auto bg-primary text-on-primary hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Send size={15} aria-hidden="true" />
            <span>{sendMutation.isPending ? 'Sending...' : 'Send Notification'}</span>
          </button>
        </div>
      </form>

      <ManagerCommunicationNotificationCenterFlyerModal
        isOpen={isFlyerOpen}
        onClose={() => setIsFlyerOpen(false)}
        customDraftBody={messageValue}
      />
    </div>
  );
}
