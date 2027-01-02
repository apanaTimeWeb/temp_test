'use client';
// RESPONSIBILITY: Accessible confirmation alertdialog guarding referral bonus approval and payout voucher reversal.

import type { ReferralRow } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { CheckCircle2, Loader2, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useEffect, useId, useRef } from 'react';

export interface ManagerMembersReferralBonusActionConfirmModalProps {
  target: { mode: 'approve' | 'reverse'; row: ReferralRow } | null;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ManagerMembersReferralBonusActionConfirmModal({
  target,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: ManagerMembersReferralBonusActionConfirmModalProps) {
  const tUi = useTranslations('manager.manager_referral_bonus.ui');
  const titleId = useId();
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = Boolean(target);
  useModalScrollLock(isOpen);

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
  const { mode, row } = target;
  const isReverse = mode === 'reverse';
  const shortId = row.id.length > 12 ? row.id.slice(0, 8).toUpperCase() : row.id;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid={`referral-${mode}-confirm-dialog`}
      onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) onCancel(); }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog flex flex-col items-center text-center">
        <div className={`w-12 h-12 rounded-full border border-border flex items-center justify-center mb-3.5 shrink-0 ${isReverse ? 'bg-warning-bg text-warning-text' : 'bg-success-bg text-success-text'}`}>
          {isReverse ? <RotateCcw size={22} aria-hidden="true" /> : <CheckCircle2 size={22} aria-hidden="true" />}
        </div>
        <h3 id={titleId} className="text-base font-bold text-text-primary">
          {isReverse ? tUi('action_reverse_title', { id: shortId }) : tUi('action_approve_title', { id: shortId })}
        </h3>
        <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
          {isReverse
            ? tUi('action_reverse_body', { voucher: row.latestVoucherId || tUi('action_voucher_fallback'), referrer: row.referrer, referred: row.referred })
            : tUi('action_approve_body', { bonus: row.bonus, method: row.method || tUi('action_method_fallback'), referrer: row.referrer, referred: row.referred })}
        </p>
        <div className="grid grid-cols-2 gap-2.5 w-full mt-5">
          <button
            type="button"
            disabled={isSubmitting}
            data-testid={`referral-${mode}-cancel-btn`}
            onClick={onCancel}
            className="min-h-11 text-xs px-3 rounded-lg font-semibold border border-border bg-card text-text-primary hover:bg-surface-hover inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" />
            <span>{tUi('action_cancel')}</span>
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            data-testid={`referral-${mode}-confirm-btn`}
            onClick={onConfirm}
            className={`min-h-11 inline-flex items-center justify-center gap-1.5 text-xs px-3 rounded-lg font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50 ${isReverse ? 'bg-warning text-on-warning' : 'bg-success text-on-success'}`}
          >
            {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : isReverse ? <RotateCcw size={14} aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}
            <span>{isSubmitting ? tUi('action_processing') : isReverse ? tUi('action_confirm_reverse') : tUi('action_confirm_approve')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
