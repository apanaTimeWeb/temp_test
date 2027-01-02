'use client';

import type { ManagerMembersEnquiriesEnquiry } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { maskManagerEnquiriesPhone } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle,Check,X,XCircle } from 'lucide-react';
import { useEffect,useState } from 'react';
import { createPortal } from 'react-dom';

export interface ManagerMembersEnquiriesLostReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  enquiry: Pick<ManagerMembersEnquiriesEnquiry, 'id' | 'name' | 'phone' | 'shift'> | null;
  onConfirm: (reason: string, notes?: string) => void;
}

export const MANAGER_CRM_LOST_REASONS = [
  { id: 'fee_high', label: 'High Fee Structure', desc: 'Fees above budget / expensive' },
  { id: 'seat_unavailable', label: 'Seat / Shift Unavailable', desc: 'Preferred seat or shift not available' },
  { id: 'joined_another', label: 'Joined Another Library', desc: 'Enrolled in a competitor library' },
  { id: 'distance_commute', label: 'Distance / Commute Issue', desc: 'Too far or travel inconvenience' },
  { id: 'timing_mismatch', label: 'Shift Timing Mismatch', desc: 'Slot hours do not match schedule' },
  { id: 'exam_postponed', label: 'Exam Postponed / Stopped Prep', desc: 'Preparation stopped or exam delayed' },
  { id: 'other', label: 'Other Reason', desc: 'Other specific reason (specify in remarks)' },
] as const;

export function ManagerMembersEnquiriesLostReasonModal({
  isOpen,
  onClose,
  enquiry,
  onConfirm,
}: ManagerMembersEnquiriesLostReasonModalProps) {
  useModalScrollLock(isOpen);
  const [selectedReason, setSelectedReason] = useState<string>(MANAGER_CRM_LOST_REASONS[0].label);
  const [notes, setNotes] = useState<string>('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !enquiry) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReason) return;
    onConfirm(selectedReason, notes.trim());
    setNotes('');
    onClose();
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lost-reason-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-page/80 backdrop-blur-sm motion-safe:transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog (Direct presentation without inner scroll box) */}
      <div className="menq-modal-dialog relative z-10 w-full max-w-2xl border border-danger rounded-2xl shadow-2xl overflow-hidden motion-safe:animate-in fade-in zoom-in-95 motion-safe:duration-200 my-auto">
        {/* Header */}
        <div className="menq-modal-rose-header px-6 py-4 border-b border-danger flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-danger-bg border border-danger text-danger-text flex items-center justify-center shrink-0">
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
            <div>
              <h2 id="lost-reason-modal-title" className="font-bold text-base text-text-primary">
                Mark Enquiry as Lost
              </h2>
              <p className="text-xs text-danger-text">
                Select the primary reason why this lead could not convert
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            title="Close dialog"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Lead Context Banner */}
        <div className="menq-inset-strip px-6 py-2.5 border-b flex items-center justify-between text-xs">
          <div>
            <span className="text-text-secondary">Candidate: </span>
            <span className="font-semibold text-primary-text">{enquiry.name}</span>
            <span className="text-text-secondary font-mono ml-2">({maskManagerEnquiriesPhone(enquiry.phone)})</span>
          </div>
          {enquiry.shift && (
            <span className="text-primary-text bg-primary-subtle border border-primary px-2 py-0.5 rounded-md text-xs">
              Shift: {enquiry.shift}
            </span>
          )}
        </div>

        {/* Reason Selection Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2.5">
              Select Primary Reason for Dropping *
            </label>
            {/* Direct 2-Column Grid: All options directly visible without any inner scrollbar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MANAGER_CRM_LOST_REASONS.map((r) => {
                const isSelected = selectedReason === r.label;
                const isOther = r.id === 'other';
                return (
                  <label
                    key={r.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer motion-safe:transition-all ${
                      isOther ? 'sm:col-span-2' : ''
                    } ${
                      isSelected
                        ? 'bg-danger-bg border-danger text-primary-text shadow-md'
                        : 'menq-reason-idle text-text-secondary'
                    }`}
                  >
                    <input id={`lost-reason-${r.id}`}
                      type="radio"
                      name="lostReason"
                      value={r.label}
                      checked={isSelected}
                      onChange={() => setSelectedReason(r.label)}
                      className="mt-0.5 text-danger-text focus:ring-danger h-3.5 w-3.5 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-text-primary block">{r.label}</span>
                      <span className="text-xs text-text-secondary leading-tight block mt-0.5">
                        {r.desc}
                      </span>
                    </div>
                    {isSelected && <Check size={15} className="text-danger-text shrink-0 mt-0.5" />}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="lost-reason-notes"
              className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1"
            >
              Manager Remarks / Additional Details (Optional)
            </label>
            <textarea name="lost_reason_notes" maxLength={1000}
              id="lost-reason-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Student found library too far from coaching; offered 10% discount but declined."
              className="menq-dark-input w-full border rounded-xl px-3 py-2 text-xs text-primary-text placeholder:text-text-secondary outline-none focus:border-danger focus:ring-1 focus:ring-danger motion-safe:transition-all resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 px-5 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger font-bold text-xs shadow-md motion-safe:transition-all cursor-pointer"
            >
              <XCircle size={15} />
              Confirm & Mark as Lost
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (mounted && typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
}
