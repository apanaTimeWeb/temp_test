'use client';
// RESPONSIBILITY: AdminSupportCreateTicketForm component owned by admin_support; responsibility folder: admin_support_components_forms.

import type { AdminSupportCreateTicketFormProps } from '@/app/frontend_admin/admin_settings/settings_support/types/AdminSettingsSupportTypes';
import { format } from 'date-fns';
import { enIN,hi } from 'date-fns/locale';

import { AdminSettingsSupportAttachmentInput } from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportAttachmentInput';
import { ADMIN_SUPPORT_TICKET_CATEGORY_OPTIONS, ADMIN_SUPPORT_TICKET_PRIORITY_OPTIONS } from '@/app/frontend_admin/admin_settings/settings_support/constants/admin_settings_support.constants';
import useAdminSettingsSupportUnsavedChangesGuard from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportUnsavedChangesGuard';
import { AdminSupportTicketSchema,type AdminSupportTicketFormValues } from '@/app/frontend_admin/admin_settings/settings_support/schemas/AdminSettingsSupportTicketSchema';
import { getAdminSupportValidationMessageKey } from '@/app/frontend_admin/admin_settings/settings_support/utils/AdminSettingsSupportValidationUtils';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminCreateSupportTicket, type CreatedSupportTicketItem } from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportData';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft,CheckCircle2,Send,Ticket } from 'lucide-react';
import { useLocale,useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback,useState } from 'react';
import { useForm } from 'react-hook-form';

/** Submits an administrative support ticket to the backend database and renders confirmation details. */
export default function AdminSupportCreateTicketForm({ onCancel }: AdminSupportCreateTicketFormProps) {
  const t = useTranslations('ADMIN_SUPPORT');
  const router = useRouter();
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const locale = useLocale();
  const { submitTicket } = useAdminCreateSupportTicket();
  const { selectedBranch, branches } = useAdminBranch();
  const [pickedBranchId, setPickedBranchId] = useState<string>('');
  const [createdTicket, setCreatedTicket] = useState<CreatedSupportTicketItem | null>(null);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<AdminSupportTicketFormValues>({
    resolver: zodResolver(AdminSupportTicketSchema),
    defaultValues: { category: 'other', priority: 'medium', subject: '', description: '' },
    mode: 'onBlur',
  });
  const handleBlockedNavigation = useCallback((href: string) => { setPendingHref(href); setShowDiscardDialog(true); }, []);
  useAdminSettingsSupportUnsavedChangesGuard(isDirty, handleBlockedNavigation, isSubmitting);
  const requestCancel = () => { if (isDirty) { setPendingHref(null); setShowDiscardDialog(true); return; } onCancel(); };
  const discardDraft = () => { const destination = pendingHref; reset({ category: 'other', priority: 'medium', subject: '', description: '' }); setPendingHref(null); setShowDiscardDialog(false); if (destination) router.push(destination); else onCancel(); };

  const handleCreateTicket = handleSubmit(async (values) => {
    const resolvedBranchId = selectedBranch?.id ?? (pickedBranchId || branches[0]?.id);
    await submitTicket(
      {
        branchId: resolvedBranchId,
        category: values.category,
        priority: values.priority,
        subject: values.subject,
        description: values.description,
        attachmentFile,
      },
      (ticket, meta) => {
        setCreatedTicket(ticket);
        setAttachmentError(meta?.attachmentError ?? null);
        setAttachmentFile(null);
        reset({ category: 'other', priority: 'medium', subject: '', description: '' });
      },
    );
  });

  if (createdTicket) {
    const ticketRef = createdTicket.ticketCode || createdTicket.id;
    return (
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5" aria-labelledby="admin-support-ticket-created-title">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="h-10 w-10 rounded-xl bg-success-bg border border-success flex items-center justify-center text-success-text shrink-0">
            <CheckCircle2 size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 id="admin-support-ticket-created-title" className="text-base font-bold text-text-primary">{t('TICKET_CREATED_TITLE')}</h2>
            <p className="text-xs text-text-secondary mt-0.5">{t('TICKET_CREATED_SUBTITLE')}</p>
          </div>
        </div>

        <p role="status" className="rounded-xl border border-success bg-success-bg p-3.5 text-xs text-success-text font-medium">{t('TICKET_REFERENCE_LABEL', { ref: ticketRef })}</p>
        {attachmentError && (
          <p role="alert" data-testid="admin_support-attachment-upload-error" className="rounded-xl border border-danger bg-danger-bg p-3.5 text-xs text-danger-text font-medium">{attachmentError}</p>
        )}

        <dl className="grid gap-3.5 sm:grid-cols-2 rounded-2xl border border-border bg-surface-highlight p-4 sm:p-5">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_SUBJECT')}</dt>
            <dd className="text-sm font-bold text-text-primary mt-1">{createdTicket.subject}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_PRIORITY')}</dt>
            <dd className="text-sm font-bold text-text-primary mt-1">{t(ADMIN_SUPPORT_TICKET_PRIORITY_OPTIONS.find((option) => option.value === createdTicket.priority)?.labelKey ?? 'PRIORITY_MEDIUM')}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_CATEGORY')}</dt>
            <dd className="text-sm font-bold text-text-primary mt-1">{t(ADMIN_SUPPORT_TICKET_CATEGORY_OPTIONS.find((option) => option.value === createdTicket.category)?.labelKey ?? 'CATEGORY_OTHER')}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_CREATED_AT')}</dt>
            <dd className="text-sm font-mono text-text-secondary mt-1">{Number.isNaN(new Date(createdTicket.createdAt).getTime()) ? '—' : format(new Date(createdTicket.createdAt), 'PPpp', { locale: locale === 'hi' ? hi : enIN })}</dd>
          </div>
          <div className="sm:col-span-2 pt-2 border-t border-border">
            <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_DESCRIPTION')}</dt>
            <dd className="whitespace-pre-wrap text-xs text-text-primary mt-1 leading-relaxed bg-card p-3 rounded-xl border border-border">{createdTicket.description}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors cursor-pointer" onClick={() => { setCreatedTicket(null); setAttachmentError(null); }}>
            <Ticket size={14} aria-hidden="true" />
            <span>{t('CREATE_ANOTHER_TICKET')}</span>
          </button>
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors cursor-pointer" onClick={requestCancel}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{t('CANCEL')}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5" aria-labelledby="admin-support-create-ticket-title">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 id="admin-support-create-ticket-title" className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Ticket size={18} className="text-primary-text" aria-hidden="true" />
            <span>{t('CREATE_TICKET_TITLE')}</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('CREATE_TICKET_SUBTITLE')}</p>
        </div>
        <button
          type="button"
          data-testid="admin_support-AdminSettingsSupportMain-control-005"
          className="min-h-11 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          onClick={requestCancel}
        >
          {t('CANCEL')}
        </button>
      </div>

      <form data-testid="admin_support-AdminSettingsSupportMain-control-006" onSubmit={handleCreateTicket} noValidate className="space-y-4">
        {!selectedBranch && branches.length > 1 && (
          <div>
            <label htmlFor="admin-support-ticket-branch" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
              {typeof t.has === 'function' && t.has('BRANCH_LABEL' as Parameters<typeof t.has>[0]) ? t('BRANCH_LABEL' as Parameters<typeof t>[0]) : 'Branch'}
            </label>
            <select id="admin-support-ticket-branch" data-testid="admin_support-ticket-branch" value={pickedBranchId || branches[0]?.id || ''} onChange={(e) => setPickedBranchId(e.target.value)} className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-support-ticket-category" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
              {t('FIELD_CATEGORY')}
            </label>
            <select
              id="admin-support-ticket-category"
              data-testid="admin_support-AdminSettingsSupportMain-control-007"
              className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus"
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'admin-support-ticket-category-error' : undefined}
              {...register('category')}
              required
            >
              {ADMIN_SUPPORT_TICKET_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
            {errors.category && (
              <p id="admin-support-ticket-category-error" className="mt-1 text-xs text-danger-text font-medium" role="alert">
                {t(getAdminSupportValidationMessageKey('category', errors.category.type))}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="admin-support-ticket-priority" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
              {t('FIELD_PRIORITY')}
            </label>
            <select
              id="admin-support-ticket-priority"
              data-testid="admin_support-AdminSettingsSupportMain-control-008"
              className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus"
              aria-invalid={Boolean(errors.priority)}
              aria-describedby={errors.priority ? 'admin-support-ticket-priority-error' : undefined}
              {...register('priority')}
              required
            >
              {ADMIN_SUPPORT_TICKET_PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
            {errors.priority && (
              <p id="admin-support-ticket-priority-error" className="mt-1 text-xs text-danger-text font-medium" role="alert">
                {t(getAdminSupportValidationMessageKey('priority', errors.priority.type))}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="admin-support-ticket-subject" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
            {t('FIELD_SUBJECT')}
          </label>
          <input
            id="admin-support-ticket-subject"
            type="text"
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus"
            placeholder={t('SUBJECT_PLACEHOLDER')}
            maxLength={160}
            {...register('subject')}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'admin-support-ticket-subject-error' : undefined}
            required
          />
          {errors.subject && (
            <p id="admin-support-ticket-subject-error" className="mt-1 text-xs text-danger-text font-medium" role="alert">
              {t(getAdminSupportValidationMessageKey('subject', errors.subject.type))}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="admin-support-ticket-description" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
            {t('FIELD_DESCRIPTION')}
          </label>
          <textarea
            id="admin-support-ticket-description"
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus min-h-28 resize-y"
            placeholder={t('DESCRIPTION_PLACEHOLDER')}
            maxLength={4000}
            {...register('description')}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'admin-support-ticket-description-error' : undefined}
            required
          />
          {errors.description && (
            <p id="admin-support-ticket-description-error" className="mt-1 text-xs text-danger-text font-medium" role="alert">
              {t(getAdminSupportValidationMessageKey('description', errors.description.type))}
            </p>
          )}
        </div>

        <AdminSettingsSupportAttachmentInput file={attachmentFile} onChange={setAttachmentFile} />

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            onClick={requestCancel}
          >
            {t('CANCEL')}
          </button>
          <button
            data-testid="admin_support-AdminSettingsSupportMain-control-009"
            type="submit"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors cursor-pointer"
            disabled={isSubmitting}
          >
            <Send size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('SUBMIT_TICKET')}</span>
          </button>
        </div>
      </form>

      <Dialog open={showDiscardDialog} onOpenChange={(open) => { if (!open) { setShowDiscardDialog(false); setPendingHref(null); } }}>
        <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay text-text-primary p-6 shadow-dialog max-w-md">
          <DialogTitle className="text-base font-bold text-text-primary">{t('UNSAVED_CHANGES_TITLE')}</DialogTitle>
          <DialogDescription className="text-xs text-text-secondary">{t('UNSAVED_CHANGES_DESCRIPTION')}</DialogDescription>
          <DialogFooter className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors cursor-pointer"
              onClick={() => { setShowDiscardDialog(false); setPendingHref(null); }}
            >
              {t('UNSAVED_CHANGES_STAY')}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger shadow-card hover:opacity-90 motion-safe:transition-opacity cursor-pointer"
              onClick={discardDraft}
            >
              {t('UNSAVED_CHANGES_LEAVE')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
