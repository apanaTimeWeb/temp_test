'use client';
// RESPONSIBILITY: Modals for creating/editing, deleting, and broadcasting notices with Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNoticesPageClient -> SuperadminCommunicationNoticesModals.

import React from 'react';
import { Plus, X, AlertTriangle, Send } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import type { SuperadminCommunicationNoticeFormValues } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesNoticeSchema';
import type { SuperadminCommunicationNotice as Notice } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';
import { useTranslations } from 'next-intl';
import { useSuperadminCommunicationNoticesValidationMessage } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/hooks/useSuperadminCommunicationNoticesValidationMessage';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface NoticesModalsProps {
  showAdd: boolean;
  editItem: Notice | null;
  deleteItem: Notice | null;
  broadcastItem: Notice | null;
  isDeleting?: boolean;
  isBroadcasting?: boolean;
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
  const today = new Date().toISOString().split('T')[0];

  useModalScrollLock(Boolean(showAdd || deleteItem || broadcastItem));

  return (
    <>
      {/* Add / Edit Notice Modal */}
      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-add-edit-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-md p-3 sm:p-4 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseAdd();
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-overlay p-5 sm:p-7 shadow-dialog space-y-5 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="text-base font-bold text-text-primary flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-info-bg text-info-text">
                  <Plus size={18} aria-hidden="true" />
                </div>
                <span id="notice-add-edit-title">{editItem ? tCopy('COPY.EDIT_NOTICE_ACTION') : tCopy('COPY.POST_NOTICE_ACTION')}</span>
              </div>
              <button
                type="button"
                onClick={onCloseAdd}
                className="p-1.5 rounded-lg text-text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-all cursor-pointer"
                aria-label={tCopy('COPY.CLOSE_ADD_EDIT_NOTICE_DIALOG')}
                data-testid="superadmin-communication-communication-notices-close-add-edit-notice-dialog-5"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit(onSave)}
              noValidate
              className="space-y-4"
              data-testid="superadmin-superadmin-communication-notices-page-client-form-line-119"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5" htmlFor="notice-title">
                  {tCopy('COPY.TITLE')} <span className="text-danger-text">*</span>
                </label>
                <input
                  maxLength={120}
                  id="notice-title"
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-all"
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
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring resize-none motion-safe:transition-all"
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
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-all cursor-pointer"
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

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={onCloseAdd}
                  className="px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
                  data-testid="superadmin-communication-communication-notices-cancel-9"
                >
                  {tCopy('COPY.CANCEL')}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all motion-safe:active:scale-95 disabled:opacity-50 cursor-pointer"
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
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-md p-3 sm:p-4 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelDelete();
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-border bg-overlay p-6 shadow-dialog space-y-4 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out">
            <div className="flex items-center gap-2.5 text-danger-text">
              <AlertTriangle size={20} aria-hidden="true" />
              <p id="notice-delete-title" className="text-base font-bold text-text-primary">{tCopy('COPY.DELETE_NOTICE')}</p>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Are you sure you want to delete &quot;{deleteItem.title}&quot;? This action cannot be undone.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onCancelDelete}
                className="px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-11"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger text-xs font-bold shadow-sm motion-safe:transition-all disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-communication-communication-notices-delete-12"
              >
                {isDeleting ? 'Deleting…' : tCopy('COPY.DELETE')}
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
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-md p-3 sm:p-4 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelBroadcast();
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-border bg-overlay p-6 shadow-dialog space-y-4 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out">
            <div className="flex items-center gap-2.5 text-info-text">
              <Send size={20} aria-hidden="true" />
              <p id="notice-broadcast-title" className="text-base font-bold text-text-primary">{tCopy('COPY.BROADCAST_VIA_WHATSAPP')}</p>
            </div>
            <div className="rounded-xl border border-border bg-info-bg p-2.5 text-xs text-info-text">
              <strong>Cost Protection Notice:</strong> Server API broadcast triggers third-party paid gateway SMS/WhatsApp. For routine announcements, use Free WhatsApp Web (Zero API Cost).
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  const msg = `📢 *Notice: ${broadcastItem.title}*\n\n${broadcastItem.message}\n\nValid Till: ${broadcastItem.validTill || 'Further notice'}`;
                  const popup = window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                  if (popup) popup.opener = null;
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-success-bg py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-all cursor-pointer"
              >
                <span>Share via WhatsApp Web (Free)</span>
              </button>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onCancelBroadcast}
                className="px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-13"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmBroadcast}
                disabled={isBroadcasting}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-communication-communication-notices-broadcast-14"
              >
                {isBroadcasting ? 'Broadcasting…' : tCopy('COPY.BROADCAST')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
