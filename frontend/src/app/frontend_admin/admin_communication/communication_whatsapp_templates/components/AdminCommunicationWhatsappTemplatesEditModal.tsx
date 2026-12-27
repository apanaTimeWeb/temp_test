'use client';

import {
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CheckCircle2, MessageSquare, X } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

export interface AdminCommunicationWhatsappTemplatesEditModalProps {
  showEditModal: boolean;
  setShowEditModal: (open: boolean) => void;
  editingTemplate: AdminCommunicationWhatsappTemplate | null;
  formTitle: string;
  setFormTitle: (val: string) => void;
  formCategory: string;
  setFormCategory: (val: string) => void;
  formTrigger: string;
  setFormTrigger: (val: string) => void;
  formBody: string;
  setFormBody: (val: string | ((prev: string) => string)) => void;
  formDispatchMode: 'auto_api_single' | 'manual_free_web';
  setFormDispatchMode: (val: 'auto_api_single' | 'manual_free_web') => void;
  formIcon?: string;
  setFormIcon?: (val: string) => void;
  isDirty?: boolean;
  isSaving?: boolean;
  onSaveTemplate: () => void;
}

export function AdminCommunicationWhatsappTemplatesEditModal({
  showEditModal,
  setShowEditModal,
  editingTemplate,
  formTitle,
  setFormTitle,
  formCategory,
  setFormCategory,
  formTrigger,
  setFormTrigger,
  formBody,
  setFormBody,
  formDispatchMode,
  setFormDispatchMode,
  formIcon = '💬',
  setFormIcon,
  isDirty = false,
  isSaving = false,
  onSaveTemplate,
}: AdminCommunicationWhatsappTemplatesEditModalProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const schema = useMemo(() => z.object({
    title: z.string().trim().min(1, t('WHATSAPP_TPL_VALIDATION_TITLE')).max(160),
    body: z.string().trim().min(1, t('WHATSAPP_TPL_VALIDATION_BODY')).max(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS),
  }), [t]);
  const { setValue, trigger, clearErrors, formState: { errors } } = useForm<{ title: string; body: string }>({
    resolver: zodResolver(schema),
    defaultValues: { title: formTitle, body: formBody },
  });
  const titleError = errors.title?.message ?? '';
  const bodyError = errors.body?.message ?? '';
  const setTitleError = (msg: string) => { if (!msg) clearErrors('title'); };
  const setBodyError = (msg: string) => { if (!msg) clearErrors('body'); };

  useEffect(() => {
    setValue('title', formTitle, { shouldValidate: false });
  }, [formTitle, setValue]);

  useEffect(() => {
    setValue('body', formBody, { shouldValidate: false });
  }, [formBody, setValue]);

  const insertTokenAtCursor = (token: string) => {
    const el = bodyRef.current;
    const start = el?.selectionStart ?? formBody.length;
    const end = el?.selectionEnd ?? formBody.length;
    setFormBody((prev) => {
      const before = prev.slice(0, start);
      const after = prev.slice(end);
      const padBefore = before && !/\s$/.test(before) ? ' ' : '';
      const padAfter = after && !/^\s/.test(after) ? ' ' : '';
      const next = `${before}${padBefore}${token}${padAfter}${after}`;
      return next.length <= ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS ? next : prev;
    });
    if (el) {
      const caret = start + token.length + (start > 0 && !/\s$/.test(formBody.slice(0, start)) ? 1 : 0);
      requestAnimationFrame(() => { el.focus(); el.setSelectionRange(caret, caret); });
    }
  };

  if (!showEditModal) return null;

  const requestClose = () => {
    if (isSaving) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    setTitleError('');
    setBodyError('');
    setShowEditModal(false);
  };

  const confirmClose = () => {
    setConfirmDiscard(false);
    setTitleError('');
    setBodyError('');
    setShowEditModal(false);
  };

  const handleSave = async () => {
    const valid = await trigger(['title', 'body']);
    if (!valid) {
      if (!formTitle.trim()) titleRef.current?.focus();
      else bodyRef.current?.focus();
      return;
    }
    onSaveTemplate();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSaving) { if (confirmDiscard) setConfirmDiscard(false); else requestClose(); } }}>
      <DialogContent className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-4">
        {confirmDiscard ? (
          <div className="space-y-4">
            <DialogTitle className="text-base font-bold text-text-primary">{t('WHATSAPP_TPL_DISCARD_TITLE')}</DialogTitle>
            <DialogDescription className="text-xs text-text-secondary">{t('WHATSAPP_TPL_DISCARD_DESC')}</DialogDescription>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmDiscard(false)} className="min-h-11 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('WHATSAPP_TPL_KEEP_EDITING')}</button>
              <button type="button" onClick={confirmClose} className="min-h-11 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('WHATSAPP_TPL_DISCARD_BTN')}</button>
            </div>
          </div>
        ) : (
        <>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <DialogTitle className="text-base font-bold text-text-primary flex items-center gap-2">
            <MessageSquare size={16} className="text-success-text" aria-hidden="true" />
            <span>{editingTemplate ? t('WHATSAPP_TPL_EDIT_TITLE') : t('WHATSAPP_TPL_CREATE_TITLE')}</span>
          </DialogTitle>
          <button
            type="button"
            disabled={isSaving}
            onClick={requestClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-1.5 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            aria-label={t('BUTTON_CLOSE')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <DialogDescription className="text-xs text-text-secondary">
          {t('WHATSAPP_TPL_MODAL_DESC')}
        </DialogDescription>
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_5.5rem] gap-3">
            <div>
              <label htmlFor="wa-template-title" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                {t('WHATSAPP_TPL_FIELD_TITLE')}
              </label>
              <input
                ref={titleRef}
                id="wa-template-title"
                data-testid="admin_communication-wa-template-title-input"
                maxLength={120}
                type="text"
                aria-invalid={Boolean(titleError)}
                aria-describedby={titleError ? 'wa-template-title-error' : undefined}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                placeholder={t('WHATSAPP_TPL_FIELD_TITLE_PLACEHOLDER')}
                value={formTitle}
                onChange={(e) => { setFormTitle(e.target.value); if (titleError) setTitleError(''); }}
              />
              {titleError && <p id="wa-template-title-error" role="alert" className="mt-1 text-xs text-danger-text">{titleError}</p>}
            </div>
            {setFormIcon && (
              <div>
                <label htmlFor="wa-template-icon" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                  {t('WHATSAPP_TPL_FIELD_ICON')}
                </label>
                <input
                  id="wa-template-icon"
                  data-testid="admin_communication-wa-template-icon-input"
                  maxLength={16}
                  type="text"
                  className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-center text-base text-text-primary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  value={formIcon}
                  onChange={(e) => setFormIcon(e.target.value)}
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="wa-template-category" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                {t('WHATSAPP_TPL_FIELD_CATEGORY')}
              </label>
              <input
                id="wa-template-category"
                maxLength={64}
                type="text"
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                placeholder={t('WHATSAPP_TPL_FIELD_CATEGORY_PLACEHOLDER')}
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wa-template-trigger" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                {t('WHATSAPP_TPL_FIELD_TRIGGER')}
              </label>
              <input
                id="wa-template-trigger"
                maxLength={120}
                type="text"
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                placeholder={t('WHATSAPP_TPL_FIELD_TRIGGER_PLACEHOLDER')}
                value={formTrigger}
                onChange={(e) => setFormTrigger(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="wa-template-dispatch-mode" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
              {t('WHATSAPP_FILTER_DISPATCH_MODE')}
            </label>
            <select
              id="wa-template-dispatch-mode"
              value={formDispatchMode}
              onChange={(e) => setFormDispatchMode(e.target.value as 'auto_api_single' | 'manual_free_web')}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="manual_free_web">{t('WHATSAPP_DISPATCH_MODE_MANUAL_TAG')}</option>
              <option value="auto_api_single">{t('WHATSAPP_DISPATCH_MODE_AUTO_TAG')}</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="wa-template-body" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {t('WHATSAPP_TPL_FIELD_BODY')}
              </label>
              <span className="text-xs font-mono text-text-secondary">
                {t('WHATSAPP_TEMPLATE_CHARS_COUNT', { count: formBody.length, max: ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS })}
              </span>
            </div>
            <textarea
              ref={bodyRef}
              id="wa-template-body"
              data-testid="admin_communication-wa-template-body-input"
              maxLength={ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS}
              rows={6}
              aria-invalid={Boolean(bodyError)}
              aria-describedby={bodyError ? 'wa-template-body-error' : undefined}
              className="w-full rounded-xl border border-border bg-input p-3 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-sans leading-relaxed resize-none"
              placeholder={t('WHATSAPP_TPL_FIELD_BODY_PLACEHOLDER', { name: '{name}', seat: '{seat}', duedate: '{duedate}' })}
              value={formBody}
              onChange={(e) => { setFormBody(e.target.value); if (bodyError) setBodyError(''); }}
            />
            {bodyError && <p id="wa-template-body-error" role="alert" className="mt-1 text-xs text-danger-text">{bodyError}</p>}
          </div>
          <div>
            <span className="block text-xs font-medium text-text-secondary mb-1.5">
              {t('WHATSAPP_TPL_TOKEN_HINT')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => insertTokenAtCursor(token)}
                  className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-mono text-info-text hover:bg-info-bg hover:border-info focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
                  title={t('WHATSAPP_TPL_INSERT_TOKEN_TITLE', { token })}
                >
                  {token}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
          <button
            type="button"
            data-testid="admin_communication-wa-template-cancel-btn"
            disabled={isSaving}
            onClick={requestClose}
            className="min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
          >
            {t('WHATSAPP_BUTTON_CANCEL')}
          </button>
          <button
            type="button"
            data-testid="admin_communication-wa-template-save-btn"
            disabled={isSaving}
            onClick={() => void handleSave()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-on-success shadow-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>{editingTemplate ? t('WHATSAPP_TPL_SAVE_CHANGES') : t('WHATSAPP_TPL_CREATE_SUBMIT')}</span>
          </button>
        </div>
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}
export default AdminCommunicationWhatsappTemplatesEditModal;
