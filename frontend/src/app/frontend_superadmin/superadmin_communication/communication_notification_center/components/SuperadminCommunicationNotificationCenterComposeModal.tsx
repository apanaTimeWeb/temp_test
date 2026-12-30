'use client';
// RESPONSIBILITY: Compose and dispatch a global or account-specific notification with validation in Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> ComposeModal -> useDispatchNotificationMutation.

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Send, Loader2 } from 'lucide-react';
import {
  dispatchNotificationSchema,
  type DispatchNotificationSchema,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/schemas/SuperadminCommunicationNotificationCenterSchemas';
import {
  useDispatchNotificationMutation,
  useSuperadminTargetAccountsQuery,
  useSuperadminTemplatesQuery,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import { SuperadminCommunicationNotificationCenterComposeScopeSelector } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterComposeScopeSelector';
import { SuperadminCommunicationNotificationCenterComposeChannelSelector } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterComposeChannelSelector';
import type {
  NotificationCategory,
  NotificationChannel,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { createIdempotencyKey } from '@/lib/api';
import { ModalPortal } from '@/components/ui/ModalPortal';

export function SuperadminCommunicationNotificationCenterComposeModal() {
  const { isComposeOpen, setIsComposeOpen } = useSuperadminCommunicationNotificationCenterStore();
  const { data: accounts } = useSuperadminTargetAccountsQuery();
  const { data: templates } = useSuperadminTemplatesQuery();
  const dispatchMutation = useDispatchNotificationMutation();
  const idempotencyKeyRef = useRef<string | null>(null);

  useModalScrollLock(isComposeOpen);

  useEffect(() => {
    if (!isComposeOpen) {
      idempotencyKeyRef.current = null;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) setIsComposeOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isComposeOpen, setIsComposeOpen]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DispatchNotificationSchema>({
    resolver: zodResolver(dispatchNotificationSchema),
    defaultValues: {
      category: 'ADMIN_INVITATION',
      title: '',
      message: '',
      targetScope: 'GLOBAL',
      targetAccountId: null,
      targetRole: 'ALL_ROLES',
      channels: ['EMAIL'],
      priority: 'NORMAL',
    },
  });

  const selectedTargetScope = watch('targetScope');
  const selectedChannels = watch('channels') ?? [];

  if (!isComposeOpen) return null;

  const handleChannelToggle = (ch: NotificationChannel) => {
    const current = [...selectedChannels];
    const index = current.indexOf(ch);
    if (index > -1) {
      if (current.length > 1) {
        current.splice(index, 1);
        setValue('channels', current);
      }
    } else {
      current.push(ch);
      setValue('channels', current);
    }
  };

  const handleCategoryChange = (cat: NotificationCategory) => {
    setValue('category', cat);
    const matchedTmpl = templates?.find((t) => t.category === cat);
    if (matchedTmpl) {
      setValue('title', matchedTmpl.name);
      setValue('message', matchedTmpl.channelTemplates.email.body);
      setValue('priority', matchedTmpl.defaultPriority);
    }
  };

  const onSubmit = async (values: DispatchNotificationSchema) => {
    if (values.targetScope === 'ACCOUNT_SPECIFIC' && !values.targetAccountId?.trim()) {
      setError('targetAccountId', { type: 'manual', message: 'Please select a target library account.' });
      return;
    }
    const idempotencyKey = idempotencyKeyRef.current ?? createIdempotencyKey();
    idempotencyKeyRef.current = idempotencyKey;
    try {
      await dispatchMutation.mutateAsync({ dto: values, idempotencyKey });
      idempotencyKeyRef.current = null;
      reset();
      setIsComposeOpen(false);
    } catch {
      // Error handled by mutation onError toast; preserve key for safe retry
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        const hasDraft = Boolean(watch('title')?.trim() || watch('message')?.trim());
        if (e.target === e.currentTarget && !hasDraft) setIsComposeOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compose-modal-title"
        className="bg-overlay border border-border text-text-primary shadow-dialog rounded-3xl w-full max-w-2xl relative flex flex-col max-h-[90vh] overflow-hidden motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out"
        data-testid="notif-compose-dialog"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary-subtle border border-border text-primary-text">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 id="compose-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
                Dispatch Notification
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Send global broadcast or account-specific message across Email, SMS & WhatsApp.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsComposeOpen(false)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          <SuperadminCommunicationNotificationCenterComposeScopeSelector
            selectedTargetScope={selectedTargetScope}
            accounts={accounts}
            register={register}
            targetAccountId={watch('targetAccountId') ?? ''}
            onTargetAccountChange={(accountId) => {
              setValue('targetAccountId', accountId, { shouldDirty: true, shouldValidate: true });
              if (accountId) clearErrors('targetAccountId');
            }}
            targetAccountError={errors.targetAccountId?.message}
          />

          <SuperadminCommunicationNotificationCenterComposeChannelSelector
            selectedChannels={selectedChannels}
            onChannelToggle={handleChannelToggle}
            onCategoryChange={handleCategoryChange}
            register={register}
            channelsError={errors.channels?.message}
          />

          {(selectedChannels.includes('SMS') || selectedChannels.includes('WHATSAPP')) && (
            <div className="rounded-xl border border-border bg-warning-bg p-2.5 text-xs text-warning-text flex items-center gap-2">
              <span className="font-bold">Provider Cost Protection:</span>
              <span>Paid server API gateway credits will be consumed for {selectedChannels.filter(c => c === 'SMS' || c === 'WHATSAPP').join(' & ')} delivery. Ensure high-priority requirement before dispatching.</span>
            </div>
          )}

          {/* Subject / Title */}
          <div className="space-y-1.5">
            <label htmlFor="compose-notification-title" className="text-xs font-bold text-text-secondary">Notification Title / Email Subject</label>
            <input id="compose-notification-title" maxLength={150}
              type="text"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'compose-notification-title-error' : undefined}
              {...register('title')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring"
              placeholder="e.g. Scheduled System Maintenance"
            />
            {errors.title && <p id="compose-notification-title-error" className="text-xs text-danger-text font-semibold" role="alert">{errors.title.message}</p>}
          </div>

          {/* Message Body */}
          <div className="space-y-1.5">
            <label htmlFor="compose-notification-message" className="text-xs font-bold text-text-secondary">Message Body</label>
            <textarea id="compose-notification-message" maxLength={2000}
              rows={4}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? 'compose-notification-message-error' : undefined}
              {...register('message')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring leading-relaxed font-mono"
              placeholder="Type message content..."
            />
            {errors.message && <p id="compose-notification-message-error" className="text-xs text-danger-text font-semibold" role="alert">{errors.message.message}</p>}
          </div>

          {/* Test Recipient Override (Optional) */}
          <div className="p-3.5 rounded-2xl bg-surface border border-border space-y-2">
            <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block">
              Optional Test Transmission Override
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                id="compose-test-email"
                aria-label="Test email override"
                maxLength={254}
                type="email"
                {...register('testRecipient.email')}
                placeholder="Test email (e.g. admin@test.com)"
                className="min-h-11 px-3 py-2 rounded-xl bg-input border border-border text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
              />
              <input
                id="compose-test-phone"
                aria-label="Test phone override"
                type="tel"
                maxLength={24}
                inputMode="tel"
                {...register('testRecipient.phone')}
                placeholder="Test phone (+919800000000)"
                className="min-h-11 px-3 py-2 rounded-xl bg-input border border-border text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
              />
            </div>
          </div>

          </div>

          {/* Action Buttons (Pinned Footer) */}
          <div className="px-5 sm:px-6 py-4 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 shrink-0 bg-surface">
            <button
              type="button"
              onClick={() => setIsComposeOpen(false)}
              className="min-h-11 px-4 py-2.5 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary border border-border text-xs sm:text-sm font-semibold cursor-pointer motion-safe:transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs sm:text-sm motion-safe:active:scale-95 motion-safe:transition-all flex items-center gap-2 cursor-pointer min-w-36 justify-center shadow-sm"
              data-testid="dispatch-submit-btn"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  <span>Dispatching…</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Notification</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
