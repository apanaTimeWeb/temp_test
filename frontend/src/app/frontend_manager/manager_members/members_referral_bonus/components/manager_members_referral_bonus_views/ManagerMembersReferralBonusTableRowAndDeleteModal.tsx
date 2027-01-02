'use client';

import type { ReferralRow } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { Calendar, CheckCircle2, Clock, Gift, Loader2, Receipt, RotateCcw, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useEffect, useRef } from 'react';

export function ManagerMembersReferralBonusTableRow({
  row,
  onApprove,
  onApplyToRenewal,
  onReverseVoucher,
  onDeleteReferral,
}: {
  row: ReferralRow;
  onApprove: (id: string) => void;
  onApplyToRenewal: (referral: ReferralRow) => void;
  onReverseVoucher?: (referral: ReferralRow) => void;
  onDeleteReferral?: (id: string) => void;
}) {
  const t = useTranslations('manager.manager_referral_bonus.ui');
  const statusBadgeClass =
    row.status === 'Adjusted in Renewal'
      ? 'bg-primary-subtle text-primary-text border border-primary'
      : row.status === 'Credited'
        ? 'bg-success-bg text-success-text'
        : row.status === 'Partial'
          ? 'bg-info-bg text-info-text border border-info'
          : 'bg-warning-bg text-warning-text';

  return (
    <tr className="border-b border-border last:border-0 hover:bg-surface-hover motion-safe:transition-colors">
      <td className="py-3 px-4 font-mono font-bold text-primary-text text-xs align-middle whitespace-nowrap">{row.id}</td>
      <td className="py-3 px-4 font-semibold text-text-primary text-xs align-middle whitespace-nowrap">{row.referrer}</td>
      <td className="py-3 px-4 text-text-primary text-xs align-middle whitespace-nowrap">{row.referred}</td>
      <td className="py-3 px-4 text-text-secondary text-xs align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          <Calendar size={13} className="text-primary-text shrink-0" />
          <span>{row.date}</span>
        </span>
      </td>
      <td className="py-3 px-4 font-bold text-success-text text-xs font-mono align-middle whitespace-nowrap">{row.bonus}</td>
      <td className="py-3 px-4 text-text-secondary text-xs align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          <Gift size={13} className="text-warning-text shrink-0" />
          <span>{row.method || '—'}</span>
        </span>
      </td>
      <td className="py-3 px-4 align-middle whitespace-nowrap">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass}`}>
          {row.status === 'Adjusted in Renewal' ? (
            <Receipt size={12} className="shrink-0" />
          ) : row.status === 'Credited' ? (
            <CheckCircle2 size={12} className="shrink-0" />
          ) : (
            <Clock size={12} className="shrink-0" />
          )}
          <span>{row.status}</span>
        </span>
      </td>
      <td className="py-3 px-4 text-right align-middle whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5 justify-end">
          {row.status === 'Adjusted in Renewal' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary-subtle text-primary-text border border-primary">
              <CheckCircle2 size={12} className="shrink-0" />
              <span>{t('row_adjusted_badge', { bonus: row.bonus })}</span>
            </span>
          ) : (
            <>
              {(row.status === 'Pending' || row.status === 'Partial') && (
                <>
                  <button
                    type="button"
                    onClick={() => onApprove(row.id)}
                    className="mgr-btn-primary text-xs min-h-11 px-3 inline-flex items-center gap-1.5 rounded-lg font-semibold motion-safe:transition-colors"
                    title={t('row_approve_title')}
                  >
                    <CheckCircle2 size={13} className="shrink-0 text-on-primary" />
                    <span>{t('row_approve_btn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyToRenewal(row)}
                    className="inline-flex items-center gap-1.5 text-xs min-h-11 px-3 rounded-lg font-semibold bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer"
                    title={t('row_apply_renewal_title', { bonus: row.bonus, referrer: row.referrer })}
                    data-testid={`apply-renewal-btn-${row.id}`}
                  >
                    <Receipt size={13} className="shrink-0 text-on-success" />
                    <span>{t('row_apply_renewal_btn')}</span>
                  </button>
                </>
              )}
            </>
          )}
          {onReverseVoucher && row.latestVoucherId && (
            <button
              type="button"
              onClick={() => onReverseVoucher(row)}
              data-testid={`reverse-voucher-btn-${row.id}`}
              className="inline-flex items-center justify-center p-1.5 min-h-11 min-w-11 rounded-lg border border-border text-warning-text hover:bg-warning-bg motion-safe:transition-colors cursor-pointer"
              title={t('row_reverse_voucher_title')}
              aria-label={t('row_reverse_voucher_aria', { id: row.id })}
            >
              <RotateCcw size={14} className="shrink-0" />
            </button>
          )}
          {onDeleteReferral && (
            <button
              type="button"
              onClick={() => onDeleteReferral(row.id)}
              className="inline-flex items-center justify-center p-1.5 min-h-11 min-w-11 rounded-lg border border-border text-danger-text hover:border-danger hover:bg-danger-bg motion-safe:transition-colors cursor-pointer"
              title={t('row_delete_title', { id: row.id })}
              aria-label={t('row_delete_aria', { id: row.id })}
            >
              <Trash2 size={14} className="shrink-0" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export function ManagerMembersReferralBonusDeleteModal({
  deleteTarget,
  isDeleting = false,
  onCancel,
  onConfirm,
}: {
  deleteTarget: ReferralRow | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations('manager.manager_referral_bonus.ui');
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = Boolean(deleteTarget);
  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [isOpen, isDeleting, onCancel]);

  if (!deleteTarget) return null;
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-referral-dialog-title"
    >
      <div className="w-full max-w-sm bg-overlay border border-border rounded-2xl p-5 sm:p-6 shadow-dialog motion-safe:animate-in zoom-in-95 flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-full bg-danger-bg text-danger-text border border-border flex items-center justify-center mb-3.5 shrink-0">
          <Trash2 size={22} className="text-danger-text shrink-0" />
        </div>
        <h3 id="delete-referral-dialog-title" className="text-base font-bold text-primary-text">
          {t('delete_modal_title')}
        </h3>
        <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
          {t('delete_modal_body', { id: deleteTarget.id, referred: deleteTarget.referred })}
        </p>
        <div className="grid grid-cols-2 gap-2.5 w-full mt-5">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="mgr-btn mgr-btn-secondary min-h-11 text-xs px-3 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <X size={14} className="text-text-secondary shrink-0" />
            <span>{t('delete_modal_cancel')}</span>
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="min-h-11 inline-flex items-center justify-center gap-1.5 text-xs px-3 rounded-lg font-semibold bg-danger text-on-danger hover:opacity-90 motion-safe:transition-colors shadow-card cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? <Loader2 size={14} className="motion-safe:animate-spin shrink-0" /> : <Trash2 size={14} className="text-on-danger shrink-0" />}
            <span>{isDeleting ? t('delete_modal_deleting') : t('delete_modal_confirm')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
