'use client';
// Responsibility: AdminCommunicationComplaintAddModal component owned by admin_communication; responsibility folder: admin_communication_complaint_add_modal.

// RESPONSIBILITY: Renders the validated complaint-entry form inside the shared focus-managed dialog.

import useAdminCommunicationComplaintsUnsavedChangesGuard from '@/app/frontend_admin/admin_communication/communication_complaints/hooks/useAdminCommunicationComplaintsUnsavedChangesGuard';
import type { AdminCommunicationComplaintAddModalProps } from '@/app/frontend_admin/admin_communication/communication_complaints/types/AdminCommunicationComplaintsComponentTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback,useState } from 'react';


/** Isolated, accessible complaint-entry modal; demo submissions mutate local session state only. */
export default function AdminCommunicationComplaintAddModal({ form, onClose, onSubmit, isDemoMode, branches = [], isAllBranches = false }: AdminCommunicationComplaintAddModalProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const router = useRouter();
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const handleBlockedNavigation = useCallback((href: string) => { setPendingHref(href); setShowDiscardDialog(true); }, []);
  useAdminCommunicationComplaintsUnsavedChangesGuard(form.formState.isDirty, handleBlockedNavigation, form.formState.isSubmitting);
  const tr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const requestClose = () => { if (form.formState.isSubmitting) return; if (form.formState.isDirty) { setPendingHref(null); setShowDiscardDialog(true); } else onClose(); };
  const discardDraft = () => { const destination = pendingHref; form.reset(); setPendingHref(null); setShowDiscardDialog(false); if (destination) router.push(destination); else onClose(); };
  const titleError = form.formState.errors.title;
  const descriptionError = form.formState.errors.description;
  const branchError = form.formState.errors.branchId;
  const phoneError = form.formState.errors.studentPhone;
  const isAnonymous = Boolean(form.watch('anonymous'));

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !form.formState.isSubmitting) { if (showDiscardDialog) { setShowDiscardDialog(false); setPendingHref(null); } else requestClose(); } }}>
      <DialogContent className="relative w-full overflow-y-auto rounded-xl border border-border bg-overlay p-6 shadow-dialog max-w-lg max-h-[90vh] space-y-4">
        {showDiscardDialog ? (<>
          <DialogTitle>{t('UNSAVED_CHANGES_TITLE')}</DialogTitle>
          <DialogDescription>{t('UNSAVED_CHANGES_DESCRIPTION')}</DialogDescription>
          <DialogFooter>
            <button type="button" className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" onClick={() => { setShowDiscardDialog(false); setPendingHref(null); }}>{t('UNSAVED_CHANGES_STAY')}</button>
            <button type="button" className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" onClick={discardDraft}>{t('UNSAVED_CHANGES_LEAVE')}</button>
          </DialogFooter>
        </>) : <>
        <button type="button" disabled={form.formState.isSubmitting} aria-label={t('COMPLAINT_DIALOG_CLOSE_LABEL')} data-testid="admin_communication-page-control-004" onClick={requestClose} className="absolute right-4 top-4 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-1 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"><X size={18} strokeWidth={2} aria-hidden="true" /></button>
        <DialogTitle className="mb-1.5 text-lg font-bold text-text-primary">{t('COMPLAINT_ADD_DIALOG_TITLE')}</DialogTitle>
        <DialogDescription className="mb-5 text-xs text-text-secondary">{t('COMPLAINT_ADD_DIALOG_DESCRIPTION')}</DialogDescription>
        <form className="flex flex-col gap-3.5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          {branches.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary" htmlFor="admin-communication-complaint-branch">
                {tr('COMPLAINT_BRANCH_LABEL', 'Branch')} {isAllBranches && <span className="text-danger-text">{t('FORM_REQUIRED')}</span>}
              </label>
              <select id="admin-communication-complaint-branch" data-testid="admin_communication-complaint-branch-select" aria-invalid={Boolean(branchError)} aria-describedby={branchError ? 'admin-communication-complaint-branch-error' : undefined} className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50" {...form.register('branchId')}>
                <option value="">{tr('COMPLAINT_BRANCH_PLACEHOLDER', 'Select a branch...')}</option>
                {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </select>
              {branchError && <p id="admin-communication-complaint-branch-error" className="mt-1 text-sm text-danger-text" role="alert">{branchError.message}</p>}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary" htmlFor="admin-communication-complaint-priority">{tr('COMPLAINT_PRIORITY_LABEL', 'Priority')}</label>
              <select id="admin-communication-complaint-priority" data-testid="admin_communication-complaint-priority-select" className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" {...form.register('priority')}>
                <option value="LOW">{tr('COMPLAINT_PRIORITY_LOW', 'Low')}</option>
                <option value="MEDIUM">{tr('PRIORITY_MEDIUM', 'Medium')}</option>
                <option value="HIGH">{tr('PRIORITY_HIGH', 'High')}</option>
                <option value="URGENT">{tr('COMPLAINT_PRIORITY_URGENT', 'Urgent')}</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary" htmlFor="admin-communication-complaint-category">{tr('COMPLAINT_CATEGORY_LABEL', 'Category')}</label>
              <input maxLength={64} id="admin-communication-complaint-category" data-testid="admin_communication-complaint-category-input" className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" placeholder={tr('COMPLAINT_CATEGORY_PLACEHOLDER', 'e.g. AC, Noise, Seat, Wi-Fi')} {...form.register('category')} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary" htmlFor="admin-communication-complaint-student">{t('COMPLAINT_STUDENT_OPTIONAL')}</label>
            <input maxLength={120} id="admin-communication-complaint-student" disabled={isAnonymous} className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50" placeholder={t('COMPLAINT_STUDENT_SEARCH_PLACEHOLDER')} {...form.register('student')} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary" htmlFor="admin-communication-complaint-phone">{tr('COMPLAINT_PHONE_LABEL', 'Student Phone (optional)')}</label>
              <input maxLength={32} type="tel" id="admin-communication-complaint-phone" disabled={isAnonymous} data-testid="admin_communication-complaint-phone-input" aria-invalid={Boolean(phoneError)} aria-describedby={phoneError ? 'admin-communication-complaint-phone-error' : undefined} className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50" placeholder={tr('COMPLAINT_PHONE_PLACEHOLDER', 'e.g. 9876543210')} {...form.register('studentPhone')} />
              {phoneError && <p id="admin-communication-complaint-phone-error" className="mt-1 text-sm text-danger-text" role="alert">{phoneError.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-text-secondary" htmlFor="admin-communication-complaint-seat">{tr('COMPLAINT_SEAT_LABEL', 'Seat Number')}</label>
              <input maxLength={40} id="admin-communication-complaint-seat" data-testid="admin_communication-complaint-seat-input" className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" placeholder={tr('COMPLAINT_SEAT_PLACEHOLDER', 'e.g. A-05')} {...form.register('seatNumber')} />
            </div>
          </div>
          <div>
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-text-primary cursor-pointer" htmlFor="admin-communication-complaint-anonymous">
              <input
                id="admin-communication-complaint-anonymous"
                type="checkbox"
                className="h-4 w-4 accent-primary"
                aria-describedby={isAnonymous ? 'admin-communication-complaint-anonymous-hint' : undefined}
                {...form.register('anonymous', {
                  onChange: (e: { target: { checked: boolean } }) => {
                    if (e.target.checked) {
                      form.setValue('student', '', { shouldValidate: true });
                      form.setValue('studentPhone', '', { shouldValidate: true });
                    }
                  },
                })}
              />
              {t('COMPLAINT_HIDE_IDENTITY')}
            </label>
            {isAnonymous && (
              <p id="admin-communication-complaint-anonymous-hint" className="text-xs text-text-secondary" role="status">
                {tr('COMPLAINT_ANONYMOUS_HINT', 'Student name and phone are cleared and hidden from staff view.')}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-danger-text" htmlFor="admin-communication-complaint-title">{t('FORM_LABEL_TITLE')} <span className="text-danger-text">{t('FORM_REQUIRED')}</span></label>
            <input maxLength={160} id="admin-communication-complaint-title" className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50" placeholder={t('COMPLAINT_TITLE_PLACEHOLDER')} aria-invalid={Boolean(titleError)} aria-describedby={titleError ? 'admin-communication-complaint-title-error' : undefined} {...form.register('title')} />
            {titleError && <p id="admin-communication-complaint-title-error" className="text-sm text-danger-text" role="alert">{titleError.message}</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.07em] text-danger-text" htmlFor="admin-communication-complaint-description">{t('FORM_LABEL_DESCRIPTION')} <span className="text-danger-text">{t('FORM_REQUIRED')}</span></label>
            <textarea maxLength={4000} id="admin-communication-complaint-description" className="min-h-24 w-full resize-y rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50" rows={4} placeholder={t('COMPLAINT_DESCRIPTION_PLACEHOLDER')} aria-invalid={Boolean(descriptionError)} aria-describedby={descriptionError ? 'admin-communication-complaint-description-error' : undefined} {...form.register('description')} />
            {descriptionError && <p id="admin-communication-complaint-description-error" className="text-sm text-danger-text" role="alert">{descriptionError.message}</p>}
          </div>
          {isDemoMode && (
            <p className="mb-3 rounded-md border border-warning-bg bg-warning-bg p-3 text-warning-text" role="status">{t('COMPLAINT_DEMO_FORM_NOTICE')}</p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-border pt-3">
            <button type="button" disabled={form.formState.isSubmitting} data-testid="admin_communication-page-control-005" onClick={requestClose} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-base">{t('BUTTON_CANCEL')}</button>
            <button type="submit" disabled={form.formState.isSubmitting} data-testid="admin_communication-page-control-006" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors motion-safe:duration-base disabled:cursor-not-allowed disabled:opacity-50">
              {form.formState.isSubmitting && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
              {isDemoMode ? t('COMPLAINT_SUBMIT_DEMO') : t('COMPLAINT_SUBMIT')}
            </button>
          </div>
        </form>
        </>}
      </DialogContent>
    </Dialog>
  );
}


export type { AdminCommunicationComplaintAddModalProps };
