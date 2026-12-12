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
  form: UseFormReturn<SuperadminCommunicationNoticeFormValues>;
  onCloseAdd: () => void;
  onSave: (values: SuperadminCommunicationNoticeFormValues) => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onCancelBroadcast: () => void;
  onConfirmBroadcast: () => void;
}

const today = new Date().toISOString().split('T')[0];

export function SuperadminCommunicationNoticesModals({
  showAdd,
  editItem,
  deleteItem,
  broadcastItem,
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

  useModalScrollLock(Boolean(showAdd || deleteItem || broadcastItem));

  return (
    <>
      {/* Add / Edit Notice Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseAdd();
          }}
        >
          <div className="w-full max-w-lg rounded-3xl border border-indigo-500/30 bg-slate-50/95 dark:bg-slate-950/95 p-6 sm:p-7 shadow-2xl space-y-5 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out">
            <div className="flex items-center justify-between pb-3 border-b border-indigo-500/20">
              <div className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-400">
                  <Plus size={18} />
                </div>
                <span>{editItem ? tCopy('COPY.EDIT_NOTICE_ACTION') : tCopy('COPY.POST_NOTICE_ACTION')}</span>
              </div>
              <button
                type="button"
                onClick={onCloseAdd}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 motion-safe:transition-all cursor-pointer"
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="notice-title">
                  {tCopy('COPY.TITLE')} <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input maxLength={30}
                  id="notice-title"
                  className="w-full rounded-xl border border-indigo-500/25 bg-white/90 dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400 motion-safe:transition-all shadow-inner"
                  placeholder={tCopy('COPY.NOTICE_TITLE')}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'notice-title-error' : undefined}
                  {...register('title')}
                  data-testid="superadmin-communication-communication-notices-notice-title-6"
                />
                {errors.title && (
                  <p id="notice-title-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {translateValidationMessage(errors.title.message)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="notice-message">
                  {tCopy('COPY.MESSAGE')} <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <textarea maxLength={1000}
                  id="notice-message"
                  className="w-full rounded-xl border border-indigo-500/25 bg-white/90 dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400 resize-none motion-safe:transition-all shadow-inner"
                  rows={4}
                  placeholder={tCopy('COPY.NOTICE_MESSAGE')}
                  aria-invalid={Boolean(translateValidationMessage(errors.message?.message))}
                  aria-describedby={translateValidationMessage(errors.message?.message) ? 'notice-message-error' : undefined}
                  {...register('message')}
                  data-testid="superadmin-communication-communication-notices-notice-message-7"
                />
                {translateValidationMessage(errors.message?.message) && (
                  <p id="notice-message-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {translateValidationMessage(errors.message?.message)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="notice-valid-till">
                  {tCopy('COPY.VALID_TILL')} <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input maxLength={30}
                  id="notice-valid-till"
                  type="date"
                  className="w-full rounded-xl border border-indigo-500/25 bg-white/90 dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400 [color-scheme:dark] motion-safe:transition-all shadow-inner cursor-pointer"
                  min={today}
                  aria-invalid={Boolean(errors.validTill)}
                  aria-describedby={errors.validTill ? 'notice-valid-till-error' : undefined}
                  {...register('validTill')}
                  data-testid="superadmin-communication-communication-notices-notice-valid-till-8"
                />
                {errors.validTill && (
                  <p id="notice-valid-till-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {translateValidationMessage(errors.validTill.message)}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-indigo-500/20">
                <button
                  type="button"
                  onClick={onCloseAdd}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 motion-safe:transition-all cursor-pointer"
                  data-testid="superadmin-communication-communication-notices-cancel-9"
                >
                  {tCopy('COPY.CANCEL')}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md motion-safe:transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelDelete();
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-rose-500/30 bg-slate-50/95 dark:bg-slate-950/95 p-6 shadow-2xl space-y-4 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out">
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <AlertTriangle size={20} />
              <p className="text-base font-bold text-slate-900 dark:text-white">{tCopy('COPY.DELETE_NOTICE')}</p>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Are you sure you want to delete &quot;{deleteItem.title}&quot;? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-3 border-t border-rose-500/20">
              <button
                type="button"
                onClick={onCancelDelete}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 motion-safe:transition-all cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-11"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-500/25 motion-safe:transition-all cursor-pointer"
                data-testid="superadmin-communication-communication-notices-delete-12"
              >
                {tCopy('COPY.DELETE')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Confirmation Modal */}
      {broadcastItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelBroadcast();
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border border-sky-500/30 bg-slate-50/95 dark:bg-slate-950/95 p-6 shadow-2xl space-y-4 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out">
            <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
              <Send size={20} />
              <p className="text-base font-bold text-slate-900 dark:text-white">{tCopy('COPY.BROADCAST_VIA_WHATSAPP')}</p>
            </div>
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-2.5 text-[11px] text-sky-700 dark:text-sky-300">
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
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 motion-safe:transition-all cursor-pointer"
              >
                <span>Share via WhatsApp Web (Free)</span>
              </button>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-sky-500/20">
              <button
                type="button"
                onClick={onCancelBroadcast}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 motion-safe:transition-all cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-13"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmBroadcast}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md shadow-sky-500/25 motion-safe:transition-all cursor-pointer"
                data-testid="superadmin-communication-communication-notices-broadcast-14"
              >
                {tCopy('COPY.BROADCAST')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
