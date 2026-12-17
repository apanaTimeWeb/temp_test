'use client';

import {
Armchair,
CheckCircle2,
FileCheck,
MessageSquare,
Phone,
Send,
User,
X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

interface ManagerCommunicationComplaintsResolveModalProps {
  complaint: ManagerCommunicationComplaintsComplaint | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmResolve: (
    complaintId: string,
    resolvedNote: string,
    shouldSendWhatsApp: boolean,
    openBrowserWhatsApp: boolean
  ) => void;
}

export function ManagerCommunicationComplaintsResolveModal({
  complaint,
  isOpen,
  onClose,
  onConfirmResolve,
}: ManagerCommunicationComplaintsResolveModalProps) {
  const [resolutionNote, setResolutionNote] = useState('');
  const [notifyStudent, setNotifyStudent] = useState(true);
  const [noteError, setNoteError] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (complaint) {
      const location = complaint.seatTag || 'workspace';
      setResolutionNote(
        `Issue inspected and resolved by library facility team for ${location}. Facility is verified operational.`
      );
      setNoteError(false);
    }
  }, [complaint]);

  if (!isOpen || !complaint) return null;

  const studentName = complaint.student || 'Student';
  const cleanPhone = (complaint.phone || '').replace(/\D/g, '');
  const hasValidPhone = cleanPhone.length >= 10;
  const targetPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const locationTag = complaint.seatTag || 'General Study Area';

  const previewMessage =
    `Hello ${studentName},\n` +
    `✅ Your complaint #${complaint.id} ("${complaint.title}") regarding [${locationTag}] has been marked as RESOLVED.\n\n` +
    `Action Taken: ${resolutionNote.trim()}\n\n` +
    `Thank you for your patience! Please feel free to reach out if you need any further help.\n` +
    `— Central Library Administration`;

  const handleResolveAndOpenWhatsApp = () => {
    if (!resolutionNote.trim()) {
      setNoteError(true);
      toast.error('Please enter a brief resolution note.', { id: 'manager-complaints-resolve-note-error' });
      if (noteRef.current) scrollAndFocusElement(noteRef.current);
      return;
    }
    if (!hasValidPhone) {
      toast.error('No student WhatsApp phone number is recorded for this complaint.', {
        id: 'manager-complaints-resolve-no-phone',
      });
      return;
    }
    const encoded = encodeURIComponent(previewMessage);
    window.open(`https://wa.me/${targetPhone}?text=${encoded}`, '_blank', 'noopener,noreferrer');
    onConfirmResolve(complaint.id, resolutionNote.trim(), true, true);
    toast.success(`Complaint #${complaint.id} resolved and WhatsApp dispatched to ${studentName}!`, {
      id: 'manager-complaints-resolve-wa-success',
    });
    onClose();
  };

  const handleResolveWithAutoNotify = () => {
    if (!resolutionNote.trim()) {
      setNoteError(true);
      toast.error('Please enter a brief resolution note.', { id: 'manager-complaints-resolve-note-empty' });
      if (noteRef.current) scrollAndFocusElement(noteRef.current);
      return;
    }
    const shouldNotify = notifyStudent && hasValidPhone;
    onConfirmResolve(complaint.id, resolutionNote.trim(), shouldNotify, false);
    if (shouldNotify) {
      toast.success(
        `Complaint #${complaint.id} marked Resolved. Automated WhatsApp notification sent to ${studentName} (+91 ${cleanPhone})!`,
        { id: 'manager-complaints-resolve-auto-wa' }
      );
    } else {
      toast.success(`Complaint #${complaint.id} marked Resolved without notification.`, {
        id: 'manager-complaints-resolve-silent',
      });
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resolve-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm motion-safe:animate-fade-in"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-border">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-success-bg text-success flex items-center justify-center border border-success">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <h3 id="resolve-modal-title" className="text-base font-bold text-text-primary">
                  Resolve Complaint & Notify Student
                </h3>
                <span className="text-micro text-text-secondary">Ticket #{complaint.id}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Complaint Details Card */}
        <div className="p-3.5 rounded-xl bg-surface border border-border space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-text-primary text-sm">{complaint.title}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-bg text-warning font-mono text-micro font-bold border border-warning">
              <Armchair size={11} /> {locationTag}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-micro text-text-secondary">
            <div className="flex items-center gap-1.5">
              <User size={12} className="text-text-secondary shrink-0" />
              <span className="truncate">{studentName}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone size={12} className="text-text-secondary shrink-0" />
              <span className="font-mono">{hasValidPhone ? `+91 ${cleanPhone}` : 'No phone on record'}</span>
            </div>
          </div>
        </div>

        {/* Resolution Note Field */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-text-primary flex items-center justify-between">
            <span>Action Taken / Resolution Note *</span>
            <span className="text-micro text-text-secondary">Included in student WhatsApp</span>
          </label>
          <textarea
            ref={noteRef}
            maxLength={1000}
            rows={2}
            value={resolutionNote}
            onChange={(e) => {
              setResolutionNote(e.target.value);
              if (noteError && e.target.value.trim()) setNoteError(false);
            }}
            aria-invalid={noteError}
            aria-describedby={noteError ? 'resolve-note-error' : undefined}
            className={`mgr-input text-xs w-full resize-none p-2.5 rounded-lg bg-surface border focus:border-primary${noteError ? ' border-danger ring-1 ring-danger/30' : ' border-border'}`}
            placeholder="Describe what was repaired, fixed, or addressed..."
            required
          />
          {noteError && (
            <p id="resolve-note-error" role="alert" className="text-danger text-xs">
              Please enter a brief resolution note.
            </p>
          )}
        </div>

        {/* Live WhatsApp Message Preview Bubble */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-micro font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
              <MessageSquare size={12} className="text-success" />
              <span>Student WhatsApp Preview</span>
            </span>
            <label className="flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={notifyStudent}
                onChange={(e) => setNotifyStudent(e.target.checked)}
                className="rounded border-border text-success focus:ring-success"
              />
              <span>Send WhatsApp Notification</span>
            </label>
          </div>

          <div className="mc-whatsapp-preview-box rounded-xl border border-success p-3 text-micro text-text-primary space-y-1 shadow-inner font-sans">
            <div className="flex items-center gap-1 text-micro text-success font-semibold mb-1">
              <CheckCircle2 size={12} />
              <span>Resolution WhatsApp Message</span>
            </div>
            <p className="mc-whatsapp-bubble whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg border">
              {previewMessage}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleResolveWithAutoNotify}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface-hover hover:bg-surface border border-border text-text-primary motion-safe:transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <FileCheck size={13} />
              <span>Resolve Status</span>
            </button>
            <button
              type="button"
              onClick={handleResolveAndOpenWhatsApp}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-md motion-safe:transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Send size={13} />
              <span>Resolve & WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
