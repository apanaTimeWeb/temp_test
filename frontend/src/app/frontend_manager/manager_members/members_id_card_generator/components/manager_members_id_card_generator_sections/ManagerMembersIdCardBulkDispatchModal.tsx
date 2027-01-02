'use client';

import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import {
  buildIdCardWhatsAppMessage,
  formatIdCardDisplayPhone,
  normalizeIdCardWhatsAppPhone,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardWhatsApp';
import { CheckCircle2, MessageSquare, Printer, Send, ShieldCheck, X } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerMembersIdCardBulkDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: ManagerStudent[];
  onRecordBulkPrint?: () => Promise<boolean>;
  onComplete: () => void;
}

export function ManagerMembersIdCardBulkDispatchModal({
  isOpen,
  onClose,
  students,
  onRecordBulkPrint,
  onComplete,
}: ManagerMembersIdCardBulkDispatchModalProps) {
  const [openedKeys, setOpenedKeys] = useState<Set<string>>(new Set());
  const [isPrinting, setIsPrinting] = useState(false);
  const [customNote, setCustomNote] = useState(
    'Please present your digital ID details at the library reception upon arrival.'
  );
  const openerRef = useRef<HTMLElement | null>(null);
  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      openerRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen || students.length === 0) return null;

  const handleSendSingle = (student: ManagerStudent) => {
    const targetPhone = normalizeIdCardWhatsAppPhone(student.phone);
    if (!targetPhone) {
      toast.error(`Valid phone number is missing for ${student.name}.`, { id: 'idcard-bulk-wa-missing' });
      return;
    }
    const displayPhone = `+${targetPhone}`;
    const user = getCurrentUser('manager');
    const orgLabel = (student.brandName ?? '').trim() || user?.libraryName?.trim() || (student.branch ?? '').trim() || user?.branchName?.trim() || 'Library Administration';

    const rawMessage = buildIdCardWhatsAppMessage({
      name: student.name, orgLabel, smartId: student.smartId,
      branch: student.branch || user?.branchName, shift: student.shift, seat: student.seat,
      locker: student.locker, plan: student.plan, status: student.status,
      joined: student.joined, expiryDate: student.expiryDate,
      helpdeskPhone: student.helpdeskPhone, footerNote: customNote,
    });
    const message = encodeURIComponent(rawMessage);

    const url = `https://wa.me/${targetPhone}?text=${message}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
    }
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'id_card',
      memberId: student.id,
    });

    setOpenedKeys((prev) => {
      const next = new Set(prev);
      next.add(student.smartId);
      return next;
    });

    toast.success(`ID Card WhatsApp opened for ${student.name} (${displayPhone})`, { id: 'idcard-bulk-wa' });
  };

  const openedCount = openedKeys.size;
  const totalCount = students.length;
  const progressPct = totalCount > 0 ? Math.round((openedCount / totalCount) * 100) : 0;
  const isComplete = openedCount === totalCount;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-id-card-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-overlay border border-border rounded-2xl shadow-dialog flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success text-on-success flex items-center justify-center shadow-sm">
              <MessageSquare size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="bulk-id-card-title" className="text-base font-bold text-text-primary">
                  Bulk ID Card WhatsApp Dispatch
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success text-on-success">
                  {students.length} Students in Queue
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Safe semi-automated click-to-chat queue (avoids popup blockers & number bans)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Progress Banner */}
          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                Dispatch Progress
              </span>
              <span className="text-sm font-bold text-text-primary">
                {openedCount} of {totalCount} ID Cards Opened ({progressPct}%)
              </span>
            </div>
            <progress
              className="mgr-idcard-progress"
              value={Math.min(100, Math.max(0, Math.round(progressPct)))}
              max={100}
              aria-label="ID card dispatch progress"
            />
          </div>

          {/* Custom Note input */}
          <div>
            <label htmlFor="id-card-custom-note" className="text-xs font-semibold text-text-secondary block mb-1">
              Instructions note appended to ID card message:
            </label>
            <input name="id_card_custom_note" maxLength={250}
              id="id-card-custom-note"
              type="text"
              aria-label="Instructions note appended to ID card message"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-border bg-surface text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
              placeholder="Enter special instructions or visiting rules..."
            />
          </div>

          {/* Students Queue List */}
          <div className="border border-border rounded-xl divide-y divide-border overflow-hidden bg-surface">
            {students.map((student) => {
              const isOpened = openedKeys.has(student.smartId);
              const phoneLabel = formatIdCardDisplayPhone(student.phone);
              return (
                <div
                  key={student.smartId}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-surface-hover motion-safe:transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-surface-highlight border border-border flex items-center justify-center font-bold text-xs text-primary-text shrink-0">
                      {student.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-text-primary leading-tight">
                        {student.name}
                      </p>
                      <p className="text-xs text-text-secondary mt-0.5">
                        <span className="font-mono">{student.smartId}</span> • Seat: {student.seat || '—'} • Shift: {student.shift || '—'} • {phoneLabel}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isOpened ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success text-on-success shadow-sm">
                        <CheckCircle2 size={13} />
                        <span>Opened</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendSingle(student)}
                        data-testid="manager-id-card-bulk-send-btn"
                        className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-colors cursor-pointer"
                        title={`Send ID Card to ${student.name}`}
                      >
                        <Send size={12} />
                        <span>Send via WhatsApp</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldCheck size={14} className="text-success-text" />
            <span>Anti-spam click-to-chat protected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPrinting}
              onClick={() => {
                void (async () => {
                  if (onRecordBulkPrint) {
                    setIsPrinting(true);
                    const allowed = await onRecordBulkPrint();
                    setIsPrinting(false);
                    if (!allowed) return;
                  }
                  window.print();
                })();
              }}
              data-testid="manager-id-card-bulk-print-btn"
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-surface border border-border text-text-primary hover:bg-surface-hover shadow-card motion-safe:transition-colors cursor-pointer disabled:opacity-60"
              title="Print all selected students' ID cards"
            >
              <Printer size={13} />
              <span>Print All Cards</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
            >
              Close
            </button>
            {isComplete && (
              <button
                type="button"
                onClick={onComplete}
                className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-colors cursor-pointer"
              >
                All Done & Clear Selection
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

