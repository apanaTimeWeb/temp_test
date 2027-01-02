'use client';

import { ManagerSettingsHelpSupportAttachmentField } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_forms/ManagerSettingsHelpSupportAttachmentField';
import { useManagerSettingsHelpSupportConfirm } from '@/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportConfirm';
import { useManagerSettingsHelpSupportTicketSubmit } from '@/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportTicketSubmit';
import { useManagerSettingsHelpSupportUnsavedChangesGuard } from '@/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportUnsavedChangesGuard';
import { managerHelpSupportTicketDraftSchema, type ManagerSettingsHelpSupportTicketDraft } from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportTicketDraftSchema';
import type { ManagerSettingsHelpSupportTicketFormProps } from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportComponentTypes';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, AlignLeft, Flame, Layers, PenLine, Send, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export function ManagerSettingsHelpSupportTicketForm({ onCancel }: ManagerSettingsHelpSupportTicketFormProps) {
  const tManagerUi = useTranslations('manager.manager_help_support.ui');
  const router = useRouter();
  const [attachment, setAttachment] = useState<File | null>(null);
  const [pendingRetryTicket, setPendingRetryTicket] = useState<{ ticketId: string; ticketCode: string } | null>(null);
  const { confirm, dialog: unsavedConfirmDialog } = useManagerSettingsHelpSupportConfirm();
  const { register, handleSubmit, formState: { errors, isDirty, isSubmitting } } = useForm<ManagerSettingsHelpSupportTicketDraft>({
    resolver: zodResolver(managerHelpSupportTicketDraftSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { category: 'billing', subject: '', description: '', priority: 'Medium' },
  });

  const hasUnsavedDraft = isDirty || Boolean(attachment);
  useManagerSettingsHelpSupportUnsavedChangesGuard({ isDirty: hasUnsavedDraft, confirm, router, tManagerUi });

  const handleCancel = () => {
    if (!hasUnsavedDraft) { onCancel(); return; }
    void confirm(tManagerUi('confirm_leave_with_unsaved_changes'), tManagerUi('cancel'), tManagerUi('continue')).then((confirmed) => {
      if (confirmed) onCancel();
    });
  };

  const submitTicket = useManagerSettingsHelpSupportTicketSubmit(() => {
    setAttachment(null);
    setPendingRetryTicket(null);
    onCancel();
  });

  const handleFormSubmit = async (data: ManagerSettingsHelpSupportTicketDraft) => {
    const result = await submitTicket(data, attachment, pendingRetryTicket ?? undefined);
    if (result.attachmentFailed && result.ticketId) {
      setPendingRetryTicket({ ticketId: result.ticketId, ticketCode: result.ticketCode ?? result.ticketId });
    }
  };

  return (
    <>
      {unsavedConfirmDialog}
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-6">
        {pendingRetryTicket && (
          <div role="alert" data-testid="manager_settings_help_support-retry-attachment-banner" className="rounded-xl border border-warning bg-warning-bg p-3 text-xs text-warning-text">
            {tManagerUi('retry_attachment_notice', { code: pendingRetryTicket.ticketCode })}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col">
            <label htmlFor="manager-ticket-category" className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-1.5 cursor-pointer">
              <span className="w-5 h-5 rounded-md bg-primary-subtle border border-primary text-text-primary flex items-center justify-center shrink-0"><Layers size={12} /></span>
              <span>{tManagerUi('category')}</span><span className="text-danger font-bold">*</span>
            </label>
            <select
              id="manager-ticket-category"
              disabled={Boolean(pendingRetryTicket)}
              className="mgr-select h-11 text-sm font-medium w-full rounded-xl bg-surface border border-border focus:border-primary focus:ring-1 focus:ring-primary px-3.5 disabled:opacity-60"
              {...register('category')}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'manager-ticket-category-error' : undefined}
            >
              <option value="billing">{tManagerUi('billing_payments')}</option>
              <option value="technical">{tManagerUi('technical_issue')}</option>
              <option value="feature">{tManagerUi('feature_request')}</option>
              <option value="account">{tManagerUi('account_settings')}</option>
              <option value="general">{tManagerUi('general_inquiry')}</option>
            </select>
            {errors.category && (
              <p id="manager-ticket-category-error" className="flex items-center gap-1.5 text-xs text-danger mt-1.5" role="alert"><AlertCircle size={13} className="shrink-0" /><span>{tManagerUi('validation_field_invalid')}</span></p>
            )}
          </div>

          <div className="flex flex-col">
            <label htmlFor="manager-ticket-priority" className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-1.5 cursor-pointer">
              <span className="w-5 h-5 rounded-md bg-warning-bg border border-warning text-warning-text flex items-center justify-center shrink-0"><Flame size={12} /></span>
              <span>{tManagerUi('priority')}</span><span className="text-danger font-bold">*</span>
            </label>
            <select
              id="manager-ticket-priority"
              disabled={Boolean(pendingRetryTicket)}
              className="mgr-select h-11 text-sm font-medium w-full rounded-xl bg-surface border border-border focus:border-warning focus:ring-1 focus:ring-warning px-3.5 disabled:opacity-60"
              {...register('priority')}
              aria-invalid={Boolean(errors.priority)}
              aria-describedby={errors.priority ? 'manager-ticket-priority-error' : undefined}
            >
              <option value="Low">{tManagerUi('low')}</option>
              <option value="Medium">{tManagerUi('medium')}</option>
              <option value="High">{tManagerUi('high')}</option>
              <option value="Urgent">{tManagerUi('urgent')}</option>
            </select>
            {errors.priority && (
              <p id="manager-ticket-priority-error" className="flex items-center gap-1.5 text-xs text-danger mt-1.5" role="alert"><AlertCircle size={13} className="shrink-0" /><span>{tManagerUi('validation_field_invalid')}</span></p>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <label htmlFor="manager-ticket-subject" className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-1.5 cursor-pointer">
            <span className="w-5 h-5 rounded-md bg-info-bg border border-info text-info-text flex items-center justify-center shrink-0"><PenLine size={12} /></span>
            <span>{tManagerUi('subject')}</span><span className="text-danger font-bold">*</span>
          </label>
          <input
            maxLength={180} id="manager-ticket-subject" type="text" required disabled={Boolean(pendingRetryTicket)}
            placeholder={tManagerUi('briefly_describe_the_issue')}
            className="mgr-input h-11 text-sm w-full rounded-xl bg-surface border border-border focus:border-info focus:ring-1 focus:ring-info px-4 disabled:opacity-60"
            {...register('subject')}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'manager-ticket-subject-error' : undefined}
          />
          {errors.subject && (
            <p id="manager-ticket-subject-error" className="flex items-center gap-1.5 text-xs text-danger mt-1.5" role="alert"><AlertCircle size={13} className="shrink-0" /><span>{tManagerUi('validation_field_invalid')}</span></p>
          )}
        </div>

        <div className="flex flex-col">
          <label htmlFor="manager-ticket-description" className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-1.5 cursor-pointer">
            <span className="w-5 h-5 rounded-md bg-success-bg border border-success text-success-text flex items-center justify-center shrink-0"><AlignLeft size={12} /></span>
            <span>{tManagerUi('description')}</span><span className="text-danger font-bold">*</span>
          </label>
          <textarea
            maxLength={2000} id="manager-ticket-description" rows={6} required disabled={Boolean(pendingRetryTicket)}
            placeholder={tManagerUi('provide_as_much_detail_as_possible')}
            className="mgr-input resize-none py-3.5 px-4 text-sm leading-relaxed w-full rounded-xl bg-surface border border-border focus:border-success focus:ring-1 focus:ring-success disabled:opacity-60"
            {...register('description')}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'manager-ticket-description-error' : undefined}
          />
          {errors.description && (
            <p id="manager-ticket-description-error" className="flex items-center gap-1.5 text-xs text-danger mt-1.5" role="alert"><AlertCircle size={13} className="shrink-0" /><span>{tManagerUi('validation_field_invalid')}</span></p>
          )}
        </div>

        <ManagerSettingsHelpSupportAttachmentField
          file={attachment} onFileChange={setAttachment}
          label={tManagerUi('attachment_optional')}
          hint={tManagerUi('attachment_hint')}
          dropLabel={tManagerUi('click_to_upload_or_drag_and_drop')}
          disabled={isSubmitting}
        />

        <div className="pt-6 border-t border-border flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button type="button" onClick={handleCancel} className="mgr-btn-secondary inline-flex items-center justify-center gap-2 text-sm font-semibold h-11 px-6 rounded-xl w-full sm:w-auto cursor-pointer">
            <X size={15} className="text-text-secondary" /><span>{tManagerUi('cancel')}</span>
          </button>
          <button type="submit" disabled={isSubmitting} className="mgr-btn-primary inline-flex items-center justify-center gap-2 text-sm font-semibold h-11 px-8 rounded-xl shadow-md w-full sm:w-auto cursor-pointer disabled:opacity-60">
            <Send size={15} /><span>{pendingRetryTicket ? tManagerUi('retry_attachment_upload') : tManagerUi('submit_ticket')}</span>
          </button>
        </div>
      </form>
    </>
  );
}
