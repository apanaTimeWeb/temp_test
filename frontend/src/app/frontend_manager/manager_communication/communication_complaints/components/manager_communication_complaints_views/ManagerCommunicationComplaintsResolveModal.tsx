'use client';
// RESPONSIBILITY: Accessible resolve modal that awaits server confirmation before WhatsApp dispatch or success toast.

import { MANAGER_COMMUNICATION_COMPLAINTS_LIMITS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { useManagerComplaintsDialogFocus } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/ManagerCommunicationComplaintsDialogFocus';
import { fetchManagerComplaintContact } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import {
  buildSafeComplaintWhatsAppUrl,
  maskComplaintPhone,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Armchair, CheckCircle2, FileCheck, Loader2, MessageSquare, Phone, Send, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerCommunicationComplaintsResolveModalProps {
  complaint: ManagerCommunicationComplaintsComplaint | null;
  isOpen: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmResolve: (
    complaintId: string,
    resolvedNote: string,
    shouldSendWhatsApp: boolean,
    openBrowserWhatsApp: boolean,
  ) => Promise<boolean> | boolean | void;
}

export function ManagerCommunicationComplaintsResolveModal({
  complaint,
  isOpen,
  isSubmitting = false,
  onClose,
  onConfirmResolve,
}: ManagerCommunicationComplaintsResolveModalProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const noteRef = useRef<HTMLTextAreaElement | null>(null);

  const [resolutionNote, setResolutionNote] = useState('');
  const [notifyStudent, setNotifyStudent] = useState(true);
  const [noteError, setNoteError] = useState(false);

  const active = Boolean(isOpen && complaint);
  useModalScrollLock(active);
  useManagerComplaintsDialogFocus(dialogRef, onClose, active);

  useEffect(() => {
    if (complaint) {
      const location = complaint.seatTag || tUi('general_area');
      setResolutionNote(tUi('resolve_default_note', { location }));
      setNoteError(false);
    }
  }, [complaint, tUi]);

  if (!isOpen || !complaint) return null;

  const studentName = complaint.student || tUi('anonymous');
  const maskedPhone = maskComplaintPhone(complaint.phone);
  const locationTag = complaint.seatTag || tUi('general_area');
  const previewMessage = tUi('resolve_wa_preview_body', {
    name: studentName,
    id: complaint.id,
    title: complaint.title,
    location: locationTag,
    note: resolutionNote.trim(),
  });
  const hasPhone = Boolean(complaint.phone);

  const validateNote = (): string | null => {
    const trimmed = resolutionNote.trim();
    if (!trimmed) {
      setNoteError(true);
      toast.error(tUi('val_resolve_note_required'), { id: 'manager-complaints-resolve-note-error' });
      if (noteRef.current) scrollAndFocusElement(noteRef.current);
      return null;
    }
    return trimmed;
  };

  const handleResolveAndOpenWhatsApp = async () => {
    const trimmed = validateNote();
    if (!trimmed) return;
    if (!hasPhone) {
      toast.error(tUi('toast_no_phone'), { id: 'manager-complaints-resolve-no-phone' });
      return;
    }
    const result = await onConfirmResolve(complaint.id, trimmed, true, true);
    if (result === false) return;
    const rawPhone = await fetchManagerComplaintContact(complaint.id);
    const waUrl = buildSafeComplaintWhatsAppUrl(rawPhone, previewMessage);
    if (!waUrl) {
      toast.error(tUi('toast_no_phone'), { id: 'manager-complaints-resolve-no-phone' });
      return;
    }
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    toast.success(tUi('toast_resolved_wa_dispatched', { id: complaint.id, name: studentName }), {
      id: 'manager-complaints-resolve-wa-success',
    });
    onClose();
  };

  const handleResolveStatus = async () => {
    const trimmed = validateNote();
    if (!trimmed) return;
    const shouldNotify = notifyStudent && hasPhone;
    const result = await onConfirmResolve(complaint.id, trimmed, shouldNotify, false);
    if (result === false) return;
    toast.success(
      tUi(shouldNotify ? 'toast_resolved_notify_success' : 'toast_resolved_silent_success', {
        id: complaint.id,
        name: studentName,
      }),
      { id: 'manager-complaints-resolve-status-success' },
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resolve-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4"
      >
        <div className="flex items-start justify-between pb-3 border-b border-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-success-bg text-success-text flex items-center justify-center border border-success shrink-0">
              <CheckCircle2 size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 id="resolve-modal-title" className="text-base font-bold text-text-primary truncate">
                {tUi('resolve_modal_title')}
              </h3>
              <span className="text-xs text-text-secondary font-mono">{tUi('ticket_number', { id: complaint.id })}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tUi('close')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shrink-0"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-text-primary text-sm">{complaint.title}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-bg text-warning-text font-mono text-xs font-bold border border-warning">
              <Armchair size={11} aria-hidden="true" /> {locationTag}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-text-secondary">
            <div className="flex items-center gap-1.5 min-w-0">
              <User size={12} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{studentName}</span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <Phone size={12} aria-hidden="true" className="shrink-0" />
              <span className="font-mono">{maskedPhone || tUi('no_phone_on_record')}</span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="resolve-note-input" className="text-xs font-semibold text-text-primary flex items-center justify-between gap-2">
            <span>{tUi('resolve_note_label')}</span>
            <span className="text-xs text-text-secondary font-normal">{tUi('resolve_note_hint')}</span>
          </label>
          <textarea
            id="resolve-note-input"
            name="resolvedNote"
            ref={noteRef}
            maxLength={MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.RESOLVED_NOTE_MAX}
            rows={2}
            value={resolutionNote}
            onChange={(e) => {
              setResolutionNote(e.target.value);
              if (noteError && e.target.value.trim()) setNoteError(false);
            }}
            aria-invalid={noteError}
            aria-describedby={noteError ? 'resolve-note-error' : undefined}
            className={`text-xs w-full resize-none p-2.5 rounded-lg bg-surface border text-text-primary outline-none focus:border-border-focus ${noteError ? 'border-danger' : 'border-border'}`}
            placeholder={tUi('resolve_note_placeholder')}
            required
          />
          {noteError && (
            <p id="resolve-note-error" role="alert" className="text-danger-text text-xs">
              {tUi('val_resolve_note_required')}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
              <MessageSquare size={12} className="text-success-text" aria-hidden="true" />
              <span>{tUi('resolve_wa_preview_title')}</span>
            </span>
            <label className="flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer select-none">
              <input
                id="resolve-notify-student"
                name="notifyStudent"
                type="checkbox"
                checked={notifyStudent}
                onChange={(e) => setNotifyStudent(e.target.checked)}
                className="rounded border-border"
              />
              <span>{tUi('resolve_send_wa_checkbox')}</span>
            </label>
          </div>
          <div className="bg-card rounded-xl border border-success p-3 text-xs text-text-primary space-y-1 font-sans">
            <p className="bg-success-bg border-success text-text-primary whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg border">
              {previewMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-3.5 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
          >
            {tUi('cancel')}
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleResolveStatus()}
              className="min-h-11 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface-hover border border-border text-text-primary cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" /> : <FileCheck size={13} aria-hidden="true" />}
              <span>{tUi('resolve_status_btn')}</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleResolveAndOpenWhatsApp()}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success text-on-primary cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Send size={13} aria-hidden="true" />
              <span>{tUi('resolve_whatsapp_btn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
