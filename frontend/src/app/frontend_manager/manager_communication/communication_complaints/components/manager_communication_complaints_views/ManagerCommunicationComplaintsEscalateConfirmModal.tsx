'use client';
// RESPONSIBILITY: Accessible confirmation alertdialog guarding irreversible complaint escalation to HQ.

import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { ArrowUpRight, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

export interface ManagerCommunicationComplaintsEscalateConfirmModalProps {
  target: ManagerCommunicationComplaintsComplaint | null;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ManagerCommunicationComplaintsEscalateConfirmModal({
  target,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: ManagerCommunicationComplaintsEscalateConfirmModalProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  const titleId = useId();
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = Boolean(target);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (openerRef.current?.isConnected) openerRef.current.focus();
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!target) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="complaint-escalate-confirm-dialog"
      onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) onCancel(); }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full border border-info bg-info-bg text-info-text flex items-center justify-center shrink-0">
              <ArrowUpRight size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id={titleId} className="text-base font-bold text-text-primary">{tUi('escalate_modal_title')}</h3>
              <p className="text-xs font-mono text-text-secondary mt-0.5 truncate">{target.id.slice(0, 8).toUpperCase()} • {target.student || tUi('escalate_modal_anonymous')}</p>
            </div>
          </div>
          <button type="button" disabled={isSubmitting} onClick={onCancel} aria-label={tUi('escalate_modal_close_aria')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {tUi('escalate_modal_body', { title: target.title })}
        </p>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button type="button" disabled={isSubmitting} data-testid="complaint-escalate-cancel-btn" onClick={onCancel} className="min-h-11 px-4 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            {tUi('escalate_modal_cancel')}
          </button>
          <button type="button" disabled={isSubmitting} data-testid="complaint-escalate-confirm-btn" onClick={onConfirm} className="min-h-11 inline-flex items-center gap-1.5 px-4 rounded-xl bg-info text-on-info text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50">
            {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <ArrowUpRight size={14} aria-hidden="true" />}
            <span>{isSubmitting ? tUi('escalate_modal_submitting') : tUi('escalate_modal_confirm')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
