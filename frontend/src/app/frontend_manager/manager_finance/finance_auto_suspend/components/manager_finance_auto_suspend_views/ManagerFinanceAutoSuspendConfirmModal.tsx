'use client';
// RESPONSIBILITY: Accessible confirmation alertdialog guarding member suspend and reinstate actions with auto-release warning.

import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { AlertTriangle, Ban, Loader2, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

export interface ManagerFinanceAutoSuspendConfirmModalProps {
  target: { mode: 'suspend' | 'reinstate'; student: SuspendedStudent } | null;
  releaseSeatOnSuspend?: boolean;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ManagerFinanceAutoSuspendConfirmModal({
  target,
  releaseSeatOnSuspend = false,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: ManagerFinanceAutoSuspendConfirmModalProps) {
  const tUi = useTranslations('manager.manager_auto_suspend.ui');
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
  const { mode, student } = target;
  const isSuspend = mode === 'suspend';
  const dueText = typeof student.dueFeeMinor === 'number' && student.dueFeeMinor > 0
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(student.dueFeeMinor / 100)
    : '';
  const dueSuffix = dueText ? `, ${dueText}` : '';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid={`auto-suspend-${mode}-confirm-dialog`}
      onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) onCancel(); }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-full border border-border flex items-center justify-center shrink-0 ${isSuspend ? 'bg-danger-bg text-danger-text' : 'bg-success-bg text-success-text'}`}>
              {isSuspend ? <Ban size={18} aria-hidden="true" /> : <RotateCcw size={18} aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <h3 id={titleId} className="text-base font-bold text-text-primary">
                {isSuspend
                  ? tUi('confirm_suspend_title', { name: student.studentName })
                  : tUi('confirm_reinstate_title', { name: student.studentName })}
              </h3>
              <p className="text-xs font-mono text-text-secondary mt-0.5">
                {tUi('confirm_meta', { smartId: student.smartId, seat: student.seat, shift: student.shift })}
              </p>
            </div>
          </div>
          <button type="button" disabled={isSubmitting} onClick={onCancel} aria-label={tUi('confirm_close_aria')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {isSuspend
            ? tUi('confirm_suspend_body', { name: student.studentName, days: student.daysOverdue, dueSuffix })
            : tUi('confirm_reinstate_body', { name: student.studentName, dueSuffix })}
        </p>

        {isSuspend && releaseSeatOnSuspend && (
          <div className="flex items-start gap-2 rounded-xl border border-warning bg-warning-bg p-3 text-xs text-warning-text">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{tUi('confirm_auto_release_warn', { seat: student.seat })}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button type="button" disabled={isSubmitting} data-testid={`auto-suspend-${mode}-cancel-btn`} onClick={onCancel} className="min-h-11 px-4 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            {tUi('confirm_cancel')}
          </button>
          <button type="button" disabled={isSubmitting} data-testid={`auto-suspend-${mode}-confirm-btn`} onClick={onConfirm} className={`min-h-11 inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50 ${isSuspend ? 'bg-danger text-on-danger' : 'bg-success text-on-success'}`}>
            {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : isSuspend ? <Ban size={14} aria-hidden="true" /> : <RotateCcw size={14} aria-hidden="true" />}
            <span>{isSubmitting ? tUi('confirm_processing') : isSuspend ? tUi('confirm_suspend_btn') : tUi('confirm_reinstate_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
