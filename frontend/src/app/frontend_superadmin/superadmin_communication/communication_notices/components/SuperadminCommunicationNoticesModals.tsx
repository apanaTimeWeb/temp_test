'use client';
// RESPONSIBILITY: Portal-mounted modals for creating/editing, deleting, and broadcasting notices with audience targeting.
// FLOW: SuperadminCommunicationNoticesPageClient -> SuperadminCommunicationNoticesModals (document.body portal).

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X, AlertTriangle, Send } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { SuperadminCommunicationNoticesAudienceFields } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/components/SuperadminCommunicationNoticesAudienceFields';
import type { SuperadminCommunicationNoticeFormValues } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesNoticeSchema';
import type {
  SuperadminCommunicationNotice as Notice,
  SuperadminCommunicationTargetLibrary,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';
import { useSuperadminCommunicationNoticesValidationMessage } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/hooks/useSuperadminCommunicationNoticesValidationMessage';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface NoticesModalsProps {
  showAdd: boolean;
  editItem: Notice | null;
  deleteItem: Notice | null;
  broadcastItem: Notice | null;
  isDeleting?: boolean;
  isBroadcasting?: boolean;
  targetLibraries: SuperadminCommunicationTargetLibrary[];
  librariesLoading: boolean;
  librariesError: boolean;
  form: UseFormReturn<SuperadminCommunicationNoticeFormValues>;
  onCloseAdd: () => void;
  onSave: (values: SuperadminCommunicationNoticeFormValues) => void | Promise<void>;
  onCancelDelete: () => void;
  onConfirmDelete: () => void | Promise<void>;
  onCancelBroadcast: () => void;
  onConfirmBroadcast: () => void | Promise<void>;
}

export function SuperadminCommunicationNoticesModals({
  showAdd,
  editItem,
  deleteItem,
  broadcastItem,
  isDeleting = false,
  isBroadcasting = false,
  targetLibraries,
  librariesLoading,
  librariesError,
  form,
  onCloseAdd,
  onSave,
  onCancelDelete,
  onConfirmDelete,
  onCancelBroadcast,
  onConfirmBroadcast,
}: NoticesModalsProps) {
  const tCopy = useTranslations('SUPERADMIN_COMMUNICATION');
  const translateValidationMessage = useSuperadminCommunicationNoticesValidationMessage();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form;
  const [mounted, setMounted] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    setMounted(true);
  }, []);

  const anyOpen = Boolean(showAdd || deleteItem || broadcastItem);
  useModalScrollLock(Boolean(mounted && anyOpen));

  useEffect(() => {
    if (!anyOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (broadcastItem) onCancelBroadcast();
      else if (deleteItem) onCancelDelete();
      else if (showAdd) void onCloseAdd();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [anyOpen, broadcastItem, deleteItem, showAdd, onCancelBroadcast, onCancelDelete, onCloseAdd]);

  if (!mounted || !anyOpen) return null;

  const content = (
    <>
      {/* Add / Edit Notice Modal */}
      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-add-edit-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) void onCloseAdd();
          }}
        >
          <div className="w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-text-primary shadow-dialog">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border shrink-0">
              <div className="text-base font-bold text-text-primary flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-info-bg text-info-text shrink-0">
                  <Plus size={18} aria-hidden="true" />
                </div>
                <span id="notice-add-edit-title" className="truncate">
                  {editItem ? tCopy('COPY.EDIT_NOTICE_ACTION') : tCopy('COPY.POST_NOTICE_ACTION')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onCloseAdd()}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                aria-label={tCopy('COPY.CLOSE_ADD_EDIT_NOTICE_DIALOG')}
                data-testid="superadmin-communication-communication-notices-close-add-edit-notice-dialog-5"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit(onSave)}
              noValidate
              className="flex-1 overflow-y-auto p-5 space-y-4"
              data-testid="superadmin-superadmin-communication-notices-page-client-form-line-119"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5" htmlFor="notice-title">
                  {tCopy('COPY.TITLE')} <span className="text-danger-text">*</span>
                </label>
                <input
                  maxLength={120}
                  id="notice-title"
                  className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  placeholder={tCopy('COPY.NOTICE_TITLE')}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'notice-title-error' : undefined}
                  {...register('title')}
                  data-testid="superadmin-communication-communication-notices-notice-title-6"
                />
                {errors.title && (
                  <p id="notice-title-error" className="mt-1 text-xs text-danger-text" role="alert">
                    {translateValidationMessage(errors.title.message)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5" htmlFor="notice-message">
                  {tCopy('COPY.MESSAGE')} <span className="text-danger-text">*</span>
                </label>
                <textarea
                  maxLength={4000}
                  id="notice-message"
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-y"
                  rows={4}
                  placeholder={tCopy('COPY.NOTICE_MESSAGE')}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'notice-message-error' : undefined}
                  {...register('message')}
                  data-testid="superadmin-communication-communication-notices-notice-message-7"
                />
                {errors.message && (
                  <p id="notice-message-error" className="mt-1 text-xs text-danger-text" role="alert">
                    {translateValidationMessage(errors.message.message)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5" htmlFor="notice-valid-till">
                  {tCopy('COPY.VALID_TILL')} <span className="text-danger-text">*</span>
                </label>
                <input
                  id="notice-valid-till"
                  type="date"
                  className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  min={editItem ? undefined : today}
                  aria-invalid={Boolean(errors.validTill)}
                  aria-describedby={errors.validTill ? 'notice-valid-till-error' : undefined}
                  {...register('validTill')}
                  data-testid="superadmin-communication-communication-notices-notice-valid-till-8"
                />
                {errors.validTill && (
                  <p id="notice-valid-till-error" className="mt-1 text-xs text-danger-text" role="alert">
                    {translateValidationMessage(errors.validTill.message)}
                  </p>
                )}
              </div>

              <SuperadminCommunicationNoticesAudienceFields
                form={form}
                targetLibraries={targetLibraries}
                librariesLoading={librariesLoading}
                librariesError={librariesError}
              />

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => void onCloseAdd()}
                  className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                  data-testid="superadmin-communication-communication-notices-cancel-9"
                >
                  {tCopy('COPY.CANCEL')}
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-colors disabled:opacity-50 cursor-pointer"
                  disabled={isSubmitting}
                  data-testid="superadmin-communication-communication-notices-update-notice-preview-10"
                >
                  {editItem ? tCopy('COPY.UPDATE_NOTICE_PREVIEW') : tCopy('COPY.POST_NOTICE_PREVIEW')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-delete-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelDelete();
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-text-primary shadow-dialog space-y-4">
            <div className="flex items-center gap-2.5 text-danger-text">
              <AlertTriangle size={20} aria-hidden="true" />
              <p id="notice-delete-title" className="text-base font-bold text-text-primary">{tCopy('COPY.DELETE_NOTICE')}</p>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              {tCopy('COPY.NOTICES_DELETE_CONFIRM_BODY', { title: deleteItem.title })}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onCancelDelete}
                className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-11"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmDelete}
                disabled={isDeleting}
                className="min-h-11 px-4 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-communication-communication-notices-delete-12"
              >
                {isDeleting ? tCopy('COPY.NOTICES_DELETING') : tCopy('COPY.DELETE')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Confirmation Modal */}
      {broadcastItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-broadcast-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelBroadcast();
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-text-primary shadow-dialog space-y-4">
            <div className="flex items-center gap-2.5 text-info-text">
              <Send size={20} aria-hidden="true" />
              <p id="notice-broadcast-title" className="text-base font-bold text-text-primary">{tCopy('COPY.BROADCAST_VIA_WHATSAPP')}</p>
            </div>
            <div className="rounded-xl border border-border bg-info-bg p-2.5 text-xs text-info-text">
              <strong>{tCopy('COPY.NOTICES_BROADCAST_COST_LABEL')}</strong> {tCopy('COPY.NOTICES_BROADCAST_COST_BODY')}
            </div>
            <button
              type="button"
              onClick={() => {
                const msg = `Notice: ${broadcastItem.title}\n\n${broadcastItem.message}\n\nValid Till: ${broadcastItem.validTill || 'Further notice'}`;
                const popup = window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                if (popup) popup.opener = null;
              }}
              className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-success-bg py-2 text-xs font-semibold text-success-text hover:opacity-90 cursor-pointer"
            >
              <span>{tCopy('COPY.NOTICES_SHARE_WHATSAPP_FREE')}</span>
            </button>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onCancelBroadcast}
                className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-13"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmBroadcast}
                disabled={isBroadcasting}
                className="min-h-11 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-communication-communication-notices-broadcast-14"
              >
                {isBroadcasting ? tCopy('COPY.NOTICES_BROADCASTING') : tCopy('COPY.BROADCAST')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return createPortal(content, document.body);
}
