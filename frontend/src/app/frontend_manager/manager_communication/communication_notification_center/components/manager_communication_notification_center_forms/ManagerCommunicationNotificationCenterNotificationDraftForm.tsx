'use client';
// RESPONSIBILITY: RHF + Zod notification composer with masked recipient phones, focus-on-error, and DTO limits.

import { ManagerCommunicationNotificationCenterChannelPicker } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterChannelPicker';
import { ManagerCommunicationNotificationCenterManualContactFields } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterManualContactFields';
import { ManagerCommunicationNotificationCenterQuickTemplates } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterQuickTemplates';
import { ManagerCommunicationNotificationCenterFlyerModal } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerModal';
import { MANAGER_NOTIFICATION_CENTER_LIMITS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import {
  useManagerNotificationMemberOptions,
  useManagerNotificationQuickTemplates,
  useManagerSendNotificationMutation,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterQueries';
import {
  managerCommunicationNotificationDraftSchema,
  type ManagerCommunicationNotificationCenterNotificationDraft,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterNotificationDraftSchema';
import type { NotificationQuickTemplate } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { maskNotificationPhone } from '@/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Layers, MessageSquare, Printer, RotateCcw, Send, Smartphone, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

const DEFAULT_DRAFT: ManagerCommunicationNotificationCenterNotificationDraft = {
  recipient: '',
  type: 'Manual member notification',
  channel: 'Email',
  message: '',
  recipientPhone: '',
  recipientEmail: '',
};

export function ManagerCommunicationNotificationCenterNotificationDraftForm() {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const { members: membersSource, isError: isMembersError, refetch: refetchMembers } = useManagerNotificationMemberOptions();
  const { templates: rawQuickTemplates, isLoading: isTemplatesLoading } = useManagerNotificationQuickTemplates();
  const sendMutation = useManagerSendNotificationMutation();
  const [draftFeedback, setDraftFeedback] = useState<string | null>(null);
  const [isFlyerOpen, setIsFlyerOpen] = useState(false);
  const draftTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
  }, []);

  const quickTemplates = useMemo<NotificationQuickTemplate[]>(
    () =>
      rawQuickTemplates.map((row) => {
    const lowerCat = (row.category ?? '').toLowerCase();
    const isDue = lowerCat.includes('due') || lowerCat.includes('fee');
    const isRenew = lowerCat.includes('renew') || lowerCat.includes('expiry');
    const type: NotificationQuickTemplate['type'] = isDue ? 'Due reminder' : isRenew ? 'Membership expiry reminder' : 'Manual member notification';
    const iconKey: NotificationQuickTemplate['iconKey'] = isDue ? 'fee' : isRenew ? 'renewal' : 'announcement';
    const badgeStyle = isDue ? 'hover:border-warning hover:bg-warning-bg text-warning-text' : isRenew ? 'hover:border-success hover:bg-success-bg text-success-text' : 'hover:border-info hover:bg-info-bg text-info-text';
    return { id: row.id, name: row.title, iconKey, type, channel: 'WhatsApp', text: row.body, badgeStyle };
      }),
    [rawQuickTemplates],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ManagerCommunicationNotificationCenterNotificationDraft>({
    resolver: zodResolver(managerCommunicationNotificationDraftSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: DEFAULT_DRAFT,
  });

  const selectedChannel = useWatch({ control, name: 'channel' });
  const recipientValue = useWatch({ control, name: 'recipient' });
  const messageValue = useWatch({ control, name: 'message' }) ?? '';
  const selectedMember = useMemo(
    () => (recipientValue === 'ALL_STUDENTS' ? undefined : membersSource.find((m) => m.id === recipientValue)),
    [membersSource, recipientValue],
  );

  const recipientOptions: ComboboxOption[] = useMemo(
    () => [
      {
        value: 'ALL_STUDENTS',
        label: tUi('broadcast_all_active_label'),
        subLabel: tUi('broadcast_all_active_sublabel'),
        badge: tUi('broadcast_badge'),
      },
      ...membersSource.map((s) => {
        const masked = maskNotificationPhone(s.phone);
        const parts = [s.seat ? `${tUi('seat_prefix')} ${s.seat}` : '', masked].filter(Boolean);
        return {
          value: s.id,
          label: `${s.name} (${s.memberCode ?? s.id})`,
          subLabel: parts.join(' · ') || undefined,
          badge: s.status,
        };
      }),
    ],
    [membersSource, tUi],
  );

  const onInvalid = () => {
    const first = Object.keys(errors)[0];
    const id = first === 'message' ? 'manager-notification-message' : first === 'type' ? 'manager-notification-type' : 'manager-notification-recipient';
    scrollAndFocusElement(document.getElementById(id));
  };

  const onSubmit = handleSubmit(async (data) => {
    const manualPhone = data.recipientPhone?.trim() ?? '';
    const manualEmail = data.recipientEmail?.trim() ?? '';
    const rawPhone = manualPhone || (selectedMember?.phone?.trim() ?? '');
    const rawEmail = manualEmail || (selectedMember?.email?.trim() ?? '');
    const recipientPhone = rawPhone && !/[•*]/.test(rawPhone) && rawPhone.length <= 32 ? rawPhone : undefined;
    const recipientEmail = rawEmail && !/[•*]/.test(rawEmail) && rawEmail.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : undefined;
    const { recipientPhone: _omitPhone, recipientEmail: _omitEmail, ...baseDraft } = data;
    try {
      await sendMutation.mutateAsync({ ...baseDraft, ...(recipientPhone ? { recipientPhone } : {}), ...(recipientEmail ? { recipientEmail } : {}) });
    } catch { return; }
    const msg = tUi('toast_notification_sent', { recipient: data.recipient, channel: data.channel });
    toast.success(msg, { id: 'manager-notif-draft-submit' });
    setDraftFeedback(msg);
    reset(DEFAULT_DRAFT);
    if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => { setDraftFeedback(null); draftTimerRef.current = null; }, 5000);
  }, onInvalid);

  const fieldError = (field: keyof ManagerCommunicationNotificationCenterNotificationDraft) =>
    errors[field] ? (
      <p id={`manager-notification-${field}-error`} className="text-xs text-danger-text mt-1" role="alert">
        {tUi('validation_field_invalid')}
      </p>
    ) : null;

  return (
    <div className="max-w-3xl">
      <div className="pb-4 border-b border-border mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-text-primary">{tUi('send_member_notification')}</h2>
        <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
          {tUi('manually_trigger_alerts_or_custom_messages_to_specific_l_3244a3')}
        </p>
      </div>

      {draftFeedback && (
        <div
          className="mb-5 rounded-xl border border-success bg-success-bg p-3.5 text-xs sm:text-sm text-success-text flex items-center gap-2.5 font-semibold"
          role="status"
          aria-live="polite"
          data-testid="manager-communication-notification-draft-feedback"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{draftFeedback}</span>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="manager-notification-recipient" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
            <span className="w-5 h-5 rounded-md bg-surface border border-border text-text-primary flex items-center justify-center shrink-0"><User size={12} aria-hidden="true" /></span>
            <span>{tUi('recipient_member_id_or_name')}</span>
            <span className="text-danger-text font-bold" aria-hidden="true">*</span>
          </label>
          <SearchableCombobox
            id="manager-notification-recipient"
            options={recipientOptions}
            value={recipientOptions.find((o) => o.label === recipientValue || o.value === recipientValue)?.value}
            onChange={(val) => {
              setValue('recipient', val, { shouldDirty: true, shouldValidate: true });
            }}
            placeholder={tUi('recipient_search_placeholder')}
            searchPlaceholder={tUi('recipient_search_input_placeholder')}
            aria-label={tUi('recipient_member_id_or_name')}
          />
          {isMembersError && (
            <div role="alert" className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              <span className="flex items-center gap-1.5"><AlertCircle size={13} aria-hidden="true" />{tErrors('MEMBERS_LOAD_FAILED')}</span>
              <button type="button" onClick={() => void refetchMembers()} className="min-h-11 px-3 rounded border border-border bg-card text-text-primary font-semibold cursor-pointer">
                {tErrors('RETRY')}
              </button>
            </div>
          )}
          {fieldError('recipient')}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="manager-notification-type" className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary">
            <span className="w-5 h-5 rounded-md bg-warning-bg border border-warning text-warning-text flex items-center justify-center shrink-0"><Layers size={12} aria-hidden="true" /></span>
            <span>{tUi('message_type')}</span>
            <span className="text-danger-text font-bold" aria-hidden="true">*</span>
          </label>
          <select id="manager-notification-type" className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs sm:text-sm font-medium" {...register('type')} aria-invalid={Boolean(errors.type)} aria-describedby={errors.type ? 'manager-notification-type-error' : undefined}>
            <option value="Due reminder">{tUi('due_reminder')}</option>
            <option value="Overdue reminder">{tUi('overdue_reminder')}</option>
            <option value="Reservation ready">{tUi('reservation_ready')}</option>
            <option value="Membership expiry reminder">{tUi('membership_expiry_reminder')}</option>
            <option value="Manual member notification">{tUi('manual_member_notification')}</option>
          </select>
          {fieldError('type')}
        </div>

        <ManagerCommunicationNotificationCenterChannelPicker
          selectedChannel={selectedChannel}
          onSelectChannel={(ch) => setValue('channel', ch, { shouldValidate: true, shouldDirty: true })}
        />
        {fieldError('channel')}

        <ManagerCommunicationNotificationCenterManualContactFields
          selectedChannel={selectedChannel}
          recipientValue={recipientValue}
          selectedMember={selectedMember}
          register={register}
          errors={errors}
        />

        {selectedChannel === 'WhatsApp' && (
          <div className="p-3.5 bg-success-bg border border-success rounded-xl flex gap-3 text-success-text text-xs sm:text-sm">
            <Smartphone size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{tUi('whatsapp_dispatch_note')}</p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              htmlFor="manager-notification-message"
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-primary"
            >
              <span className="w-5 h-5 rounded-md bg-info-bg border border-info text-info-text flex items-center justify-center shrink-0">
                <MessageSquare size={12} aria-hidden="true" />
              </span>
              <span>{tUi('message_content')}</span>
              <span className="text-danger-text font-bold" aria-hidden="true">*</span>
            </label>
            <span className="text-xs text-text-secondary font-mono">
              {tUi('message_char_count', { count: messageValue.length, max: MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX })}
            </span>
          </div>

          <ManagerCommunicationNotificationCenterQuickTemplates
            templates={quickTemplates}
            isLoading={isTemplatesLoading}
            onApplyTemplate={(tmpl) => {
              setValue('type', tmpl.type, { shouldValidate: true, shouldDirty: true });
              setValue('channel', tmpl.channel, { shouldValidate: true, shouldDirty: true });
              setValue('message', tmpl.text, { shouldValidate: true, shouldDirty: true });
              toast.success(tUi('toast_template_applied', { name: tmpl.name }), { id: 'manager-notif-draft-template' });
            }}
          />

          <textarea
            id="manager-notification-message"
            required
            rows={5}
            maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX}
            className="w-full min-h-11 px-3 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus resize-none py-3 text-xs sm:text-sm leading-relaxed"
            placeholder={tUi('type_your_message_here')}
            {...register('message')}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'manager-notification-message-error' : undefined}
          />
          {fieldError('message')}
        </div>

        <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                reset(DEFAULT_DRAFT);
                toast.info(tUi('toast_form_cleared'), { id: 'manager-notif-draft-clear' });
              }}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs sm:text-sm flex-1 sm:flex-initial"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>{tUi('clear_btn')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFlyerOpen(true)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold px-4 rounded-xl border border-warning bg-warning-bg text-warning-text motion-safe:transition-colors cursor-pointer flex-1 sm:flex-initial"
              title={tUi('print_as_flyer_title')}
            >
              <Printer size={14} aria-hidden="true" />
              <span>{tUi('print_as_flyer_btn')}</span>
            </button>
          </div>

          <button type="submit" disabled={sendMutation.isPending} className="inline-flex items-center justify-center gap-2 min-h-11 py-2.5 rounded-xl font-semibold text-on-primary bg-primary border border-primary hover:opacity-90 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer text-xs sm:text-sm px-8 w-full sm:w-auto">
            <Send size={15} aria-hidden="true" />
            <span>{sendMutation.isPending ? tUi('sending_btn') : tUi('send_notification_btn')}</span>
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
