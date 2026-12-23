'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, Plus, Ticket, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { SuperadminSupportTicket, SuperadminSupportTicketCategory } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { SUPERADMIN_SUPPORT_TICKET_SLA_HOURS, SUPERADMIN_SUPPORT_TICKET_TYPES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { SupportTicketCreateFormSchema, type SupportTicketCreateFormValues, type SupportTicketLibraryOptionContract } from '@/app/frontend_superadmin/superadmin_support/support_tickets/schemas/SuperadminSupportTicketsSchema';
import { useSuperadminSupportTicketsOverviewConfirm } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsOverviewConfirm';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import SuperadminSupportTicketsCreateContactFields from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsCreateContactFields';

interface SuperadminSupportTicketsCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTicket: (ticket: SuperadminSupportTicket) => void;
}

export default function SuperadminSupportTicketsCreateModal({ isOpen, onClose, onCreateTicket }: SuperadminSupportTicketsCreateModalProps) {
  const t = useTranslations('SUPERADMIN_SUPPORT_TICKETS');
  const confirm = useSuperadminSupportTicketsOverviewConfirm();
  const [mounted, setMounted] = useState(false);
  useModalScrollLock(isOpen);

  const { register, handleSubmit, setValue, watch, formState: { errors, isDirty, isSubmitting } } = useForm<SupportTicketCreateFormValues>({
    resolver: zodResolver(SupportTicketCreateFormSchema),
    defaultValues: { libraryId: '', tenant: '', contact: '', phone: '', email: '', category: 'Technical issue', priority: 'Medium', subject: '', desc: '' },
    mode: 'onBlur',
  });

  const libraryId = watch('libraryId');
  const contact = watch('contact') ?? '';
  const phone = watch('phone') ?? '';
  const email = watch('email') ?? '';

  const requestClose = useCallback(async () => {
    if (isDirty) {
      const ok = await confirm(t('COPY.UNSAVED_CHANGES_WARNING'));
      if (!ok) return;
    }
    onClose();
  }, [confirm, isDirty, onClose, t]);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') void requestClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, requestClose]);

  if (!isOpen || !mounted || typeof document === 'undefined') return null;

  const handleSelectLibrary = (lib: SupportTicketLibraryOptionContract | null) => {
    setValue('libraryId', lib?.id ?? '', { shouldValidate: true, shouldDirty: true });
    setValue('tenant', lib?.name ?? '', { shouldValidate: true, shouldDirty: true });
    if (lib && !contact.trim() && lib.ownerName) setValue('contact', lib.ownerName, { shouldDirty: true });
    if (lib && !phone.trim() && lib.contactPhone) setValue('phone', lib.contactPhone, { shouldDirty: true });
    if (lib && !email.trim() && lib.contactEmail) setValue('email', lib.contactEmail, { shouldDirty: true });
  };

  const onValid = (values: SupportTicketCreateFormValues) => {
    const targetHours = SUPERADMIN_SUPPORT_TICKET_SLA_HOURS[values.priority] ?? SUPERADMIN_SUPPORT_TICKET_SLA_HOURS.Medium;
    onCreateTicket({
      id: globalThis.crypto?.randomUUID?.() ?? `tkt-${Date.now()}`,
      libraryId: values.libraryId,
      subject: values.subject,
      tenant: values.tenant,
      contact: values.contact?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      email: values.email?.trim() || undefined,
      category: values.category as SuperadminSupportTicketCategory,
      priority: values.priority,
      status: 'Open',
      assignee: 'Unassigned',
      slaBreach: false,
      age: 'Just now',
      replies: 0,
      hasAttachment: false,
      desc: values.desc,
      slaTargetHours: targetHours,
      slaRemaining: `${targetHours}h 00m remaining`,
      messages: [{ id: `msg-${Date.now()}-1`, sender: values.contact?.trim() || values.tenant, role: 'tenant_admin', timestamp: new Date().toISOString(), text: values.desc }],
      internalNotes: [],
      attachmentsList: [],
      timeLimitedAccess: { hasActiveAccess: false },
    });
  };

  const tenantError = errors.libraryId?.message ? t(`COPY.${errors.libraryId.message}`) : errors.tenant?.message ? t(`COPY.${errors.tenant.message}`) : undefined;
  const subjectError = errors.subject?.message ? t(`COPY.${errors.subject.message}`) : undefined;
  const descError = errors.desc?.message ? t(`COPY.${errors.desc.message}`) : undefined;

  return createPortal(
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-md overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-base" onClick={(e) => { if (e.target === e.currentTarget) void requestClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="create-ticket-title" className="w-full max-w-xl rounded-2xl border border-border bg-overlay shadow-dialog flex flex-col max-h-[90vh] my-auto overflow-hidden text-text-primary motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border p-4 sm:p-5 shrink-0 bg-surface">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary-subtle border border-primary-border flex items-center justify-center text-primary-text shrink-0"><Ticket size={20} /></div>
            <div>
              <h2 id="create-ticket-title" className="text-base sm:text-lg font-bold text-text-primary">{t('COPY.CREATE_MODAL_TITLE')}</h2>
              <p className="text-xs text-text-secondary">{t('COPY.CREATE_MODAL_SUBTITLE')}</p>
            </div>
          </div>
          <button type="button" onClick={() => void requestClose()} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0" aria-label={t('COPY.CLOSE_DIALOG')}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit(onValid)} className="flex-1 min-h-0 flex flex-col overflow-hidden" noValidate>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            <SuperadminSupportTicketsCreateContactFields
              libraryId={libraryId}
              onSelectLibrary={handleSelectLibrary}
              contact={contact}
              setContact={(v) => setValue('contact', v, { shouldDirty: true })}
              phone={phone}
              setPhone={(v) => setValue('phone', v, { shouldDirty: true })}
              email={email}
              setEmail={(v) => setValue('email', v, { shouldDirty: true })}
              tenantError={tenantError}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="support-ticket-category" className="block text-xs font-semibold text-text-secondary mb-1.5">{t('COPY.CREATE_CATEGORY_LABEL', { count: SUPERADMIN_SUPPORT_TICKET_TYPES.length })}</label>
                <select id="support-ticket-category" {...register('category')} className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer">
                  {SUPERADMIN_SUPPORT_TICKET_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="support-ticket-priority" className="block text-xs font-semibold text-text-secondary mb-1.5">{t('COPY.CREATE_PRIORITY_LABEL')}</label>
                <select id="support-ticket-priority" {...register('priority')} className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer">
                  <option value="Urgent">{t('COPY.PRIORITY_URGENT_OPT')}</option>
                  <option value="High">{t('COPY.PRIORITY_HIGH_OPT')}</option>
                  <option value="Medium">{t('COPY.PRIORITY_MEDIUM_OPT')}</option>
                  <option value="Low">{t('COPY.PRIORITY_LOW_OPT')}</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="support-ticket-subject" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5"><FileText size={13} className="text-primary-text" /><span>{t('COPY.CREATE_SUBJECT_LABEL')}</span><span className="text-danger-text">*</span></label>
              <input id="support-ticket-subject" maxLength={240} type="text" placeholder={t('COPY.CREATE_SUBJECT_PLACEHOLDER')} aria-invalid={Boolean(subjectError)} aria-describedby={subjectError ? 'support-ticket-subject-error' : undefined} {...register('subject')} className={`w-full min-h-11 rounded-xl border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none motion-safe:transition-all ${subjectError ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'}`} />
              {subjectError && <p id="support-ticket-subject-error" role="alert" className="text-xs text-danger-text mt-1">{subjectError}</p>}
            </div>
            <div>
              <label htmlFor="support-ticket-desc" className="block text-xs font-semibold text-text-secondary mb-1.5">{t('COPY.CREATE_DESC_LABEL')} <span className="text-danger-text">*</span></label>
              <textarea id="support-ticket-desc" maxLength={5000} rows={4} placeholder={t('COPY.CREATE_DESC_PLACEHOLDER')} aria-invalid={Boolean(descError)} aria-describedby={descError ? 'support-ticket-desc-error' : undefined} {...register('desc')} className={`w-full rounded-xl border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none motion-safe:transition-all resize-none min-h-[90px] ${descError ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'}`} />
              {descError && <p id="support-ticket-desc-error" role="alert" className="text-xs text-danger-text mt-1">{descError}</p>}
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 p-4 border-t border-border bg-surface shrink-0">
            <button type="button" onClick={() => void requestClose()} className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer motion-safe:active:scale-[0.97]">{t('COPY.CONFIRM_DIALOG_CANCEL')}</button>
            <button type="submit" disabled={isSubmitting} className="min-h-11 inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-xs font-bold text-on-primary hover:bg-primary-hover shadow-card motion-safe:transition-all motion-safe:duration-150 cursor-pointer motion-safe:active:scale-[0.97] disabled:opacity-50 group"><Plus size={15} strokeWidth={2.5} className="group-hover:scale-110 motion-safe:transition-transform" /><span>{t('COPY.CREATE_SUBMIT_LABEL')}</span></button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
