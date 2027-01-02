'use client';

import { fetchManagerSecurityDepositMembers } from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import type { ManagerFinanceSecurityDepositMemberOption } from '@/app/frontend_manager/manager_finance/finance_security_deposits/schemas/ManagerFinanceSecurityDepositsApiSchema';
import { getDepositCurrencySymbol } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { StatusCodes } from 'http-status-codes';
import { CheckCircle, Loader2, PlusCircle, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useId, useRef, useState } from 'react';

export interface ManagerFinanceSecurityDepositsCollectModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSubmitting: boolean;
  todayIso: string;
  onConfirmCollect: (payload: { memberId: string; amountMajor: number; mode: string; seatCode?: string; collectedDate?: string }) => Promise<boolean>;
}

/** Accessible standalone Collect Security Deposit modal backed by live branch-scoped member lookup. */
export default function ManagerFinanceSecurityDepositsCollectModal({
  isOpen,
  onClose,
  isSubmitting,
  todayIso,
  onConfirmCollect,
}: ManagerFinanceSecurityDepositsCollectModalProps) {
  const t = useTranslations('manager.manager_security_deposits.ui');
  const titleId = useId();
  const searchId = useId();
  const amountId = useId();
  const seatId = useId();
  const dateId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState('');
  const [members, setMembers] = useState<ManagerFinanceSecurityDepositMemberOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedMember, setSelectedMember] = useState<ManagerFinanceSecurityDepositMemberOption | null>(null);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'upi' | 'bank' | 'cash'>('upi');
  const [seatCode, setSeatCode] = useState('');
  const [collectedDate, setCollectedDate] = useState(todayIso);
  const [formError, setFormError] = useState<string | null>(null);
  const [membersError, setMembersError] = useState<string | null>(null);

  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setSelectedMember(null);
    setAmount('');
    setMode('upi');
    setSeatCode('');
    setCollectedDate(todayIso);
    setFormError(null);
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus?.isConnected) prevFocus.focus();
    };
  }, [isOpen, todayIso, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      void fetchManagerSecurityDepositMembers(search)
        .then((res) => {
          if (!active) return;
          if (res.success) {
            setMembers(res.data);
            setMembersError(null);
          } else {
            setMembers([]);
            const fallback = t('collect_modal_no_students');
            const code = res.statusCode ?? 0;
            const msg = code >= StatusCodes.BAD_REQUEST && code < StatusCodes.INTERNAL_SERVER_ERROR && code !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA'
              ? resolveSafeApiErrorMessage(res.message, code, fallback)
              : fallback;
            setMembersError(msg);
          }
        })
        .catch(() => {
          if (active) {
            setMembers([]);
            setMembersError(t('collect_modal_no_students'));
          }
        })
        .finally(() => {
          if (active) setIsSearching(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOpen, search, t]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) {
      setFormError(t('collect_modal_err_select_student'));
      return;
    }
    const amtNum = Number(amount);
    if (!Number.isFinite(amtNum) || amtNum <= 0) {
      setFormError(t('collect_modal_err_amount'));
      return;
    }
    if (collectedDate && collectedDate > todayIso) {
      setFormError(t('collect_modal_err_future_date'));
      return;
    }
    setFormError(null);
    const ok = await onConfirmCollect({
      memberId: selectedMember.id,
      amountMajor: amtNum,
      mode: mode === 'bank' ? 'BANK_TRANSFER' : mode.toUpperCase(),
      seatCode: seatCode.trim() || undefined,
      collectedDate: collectedDate || todayIso,
    });
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4 motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="manager-finance-collect-deposit-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <PlusCircle size={18} className="text-primary-text" aria-hidden="true" />
            <h2 id={titleId} className="text-base font-bold text-text-primary">{t('collect_modal_title')}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t('collect_modal_close_aria')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor={searchId} className="text-xs font-semibold text-text-primary block mb-1">{t('collect_modal_student_label')}</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
              <input
                id={searchId}
                name="memberSearch"
                type="search"
                maxLength={100}
                placeholder={t('collect_modal_search_placeholder')}
                value={selectedMember ? `${selectedMember.name}${selectedMember.smartId ? ` (${selectedMember.smartId})` : ''}` : search}
                onChange={(e) => { setSelectedMember(null); setSearch(e.target.value); }}
                className="mgr-input !pl-9 text-xs w-full min-h-11"
              />
            </div>
            {!selectedMember && (
              <div className="mt-1.5 max-h-40 overflow-y-auto rounded-xl border border-border bg-card divide-y divide-border" role="listbox" aria-label={t('collect_modal_listbox_aria')}>
                {isSearching ? (
                  <p className="p-2.5 text-xs text-text-secondary flex items-center gap-1.5"><Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" /> {t('collect_modal_loading_students')}</p>
                ) : members.length === 0 ? (
                  <p className={`p-2.5 text-xs ${membersError ? 'text-danger-text' : 'text-text-secondary'}`}>{membersError ?? t('collect_modal_no_students')}</p>
                ) : (
                  members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => { setSelectedMember(m); setSeatCode(m.seatCode ?? ''); setFormError(null); }}
                      className="w-full min-h-11 text-left px-3 py-2 text-xs hover:bg-surface-hover flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-semibold text-text-primary truncate">{m.name}</span>
                      <span className="font-mono text-text-secondary shrink-0">{m.smartId || '—'}{m.seatCode ? ` · ${m.seatCode}` : ''}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={amountId} className="text-xs font-semibold text-text-primary block mb-1">{t('collect_modal_amount_label', { symbol: getDepositCurrencySymbol() })}</label>
              <input id={amountId} name="depositAmount" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t('collect_modal_amount_placeholder')} className="mgr-input text-xs min-h-11 w-full font-mono" />
            </div>
            <div>
              <label htmlFor={dateId} className="text-xs font-semibold text-text-primary block mb-1">{t('collect_modal_date_label')}</label>
              <input id={dateId} name="collectedDate" type="date" max={todayIso} value={collectedDate} onChange={(e) => setCollectedDate(e.target.value)} className="mgr-input text-xs min-h-11 w-full" />
            </div>
          </div>

          <div>
            <label htmlFor={seatId} className="text-xs font-semibold text-text-primary block mb-1">{t('collect_modal_seat_label')}</label>
            <input id={seatId} name="seatCode" type="text" maxLength={32} value={seatCode} onChange={(e) => setSeatCode(e.target.value)} placeholder={t('collect_modal_seat_placeholder')} className="mgr-input text-xs min-h-11 w-full font-mono" />
          </div>

          <div>
            <span className="text-xs font-semibold text-text-primary block mb-1">{t('collect_modal_payment_mode_label')}</span>
            <div className="grid grid-cols-3 gap-2">
              {([['upi', t('collect_modal_mode_upi')], ['bank', t('collect_modal_mode_bank')], ['cash', t('collect_modal_mode_cash')]] as const).map(([value, label]) => (
                <button key={value} type="button" onClick={() => setMode(value)} className={`min-h-11 py-2 text-xs font-semibold rounded-lg border text-center cursor-pointer motion-safe:transition-colors ${mode === value ? 'bg-primary text-on-primary border-primary' : 'bg-card text-text-secondary border-border'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {formError && <p role="alert" className="text-xs text-danger-text bg-danger-bg border border-danger rounded-lg p-2">{formError}</p>}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 text-xs">{t('collect_modal_cancel')}</button>
            <button type="submit" disabled={isSubmitting} data-testid="confirm-collect-deposit-btn" className="mgr-btn-primary min-h-11 text-xs flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle size={14} aria-hidden="true" />}
              <span>{isSubmitting ? t('collect_modal_submitting') : t('collect_modal_submit')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
