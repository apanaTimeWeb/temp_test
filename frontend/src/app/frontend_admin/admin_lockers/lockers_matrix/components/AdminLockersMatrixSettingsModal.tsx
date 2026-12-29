'use client';
// RESPONSIBILITY: Locker monthly rent, refundable caution deposit, and key replacement policy configuration modal.

import {
  formatAdminLockersMatrixCurrency,
  getAdminLockersMatrixCurrencySymbol,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/formatAdminLockersMatrixCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertCircle, KeyRound, Save, ShieldCheck, Wallet, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface LockerPricingPolicy {
  monthlyRent: number;
  securityDeposit: number;
  lostKeyFee: number;
  lateFeePerDay: number;
  branchName: string;
  currency?: string;
}

export interface AdminLockersMatrixSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPolicy: LockerPricingPolicy;
  onSavePolicy: (policy: LockerPricingPolicy) => void | boolean | Promise<void | boolean>;
}

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) return cleaned;
  return cleaned.slice(0, dotIndex + 1) + cleaned.slice(dotIndex + 1).replace(/\./g, '');
}

function parseFeeValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '.') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function AdminLockersMatrixSettingsModal({
  isOpen,
  onClose,
  currentPolicy,
  onSavePolicy,
}: AdminLockersMatrixSettingsModalProps) {
  const t = useTranslations('ADMIN_LOCKERS');
  const locale = useLocale();
  const currencySymbol = getAdminLockersMatrixCurrencySymbol(locale);
  const [monthlyRent, setMonthlyRent] = useState(String(currentPolicy.monthlyRent));
  const [securityDeposit, setSecurityDeposit] = useState(String(currentPolicy.securityDeposit));
  const [lostKeyFee, setLostKeyFee] = useState(String(currentPolicy.lostKeyFee));
  const [lateFeePerDay, setLateFeePerDay] = useState(String(currentPolicy.lateFeePerDay));
  const [branchName, setBranchName] = useState(currentPolicy.branchName);
  const [isSaving, setIsSaving] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setMonthlyRent(String(currentPolicy.monthlyRent));
      setSecurityDeposit(String(currentPolicy.securityDeposit));
      setLostKeyFee(String(currentPolicy.lostKeyFee));
      setLateFeePerDay(String(currentPolicy.lateFeePerDay));
      setBranchName(currentPolicy.branchName);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, currentPolicy]);

  const applyPreset = (rent: number, deposit: number, lostKey: number, late: number) => {
    setMonthlyRent(String(rent));
    setSecurityDeposit(String(deposit));
    setLostKeyFee(String(lostKey));
    setLateFeePerDay(String(late));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRent = parseFeeValue(monthlyRent);
    const parsedDeposit = parseFeeValue(securityDeposit);
    const parsedLostKey = parseFeeValue(lostKeyFee);
    const parsedLateFee = parseFeeValue(lateFeePerDay);

    if (parsedRent === null || parsedDeposit === null || parsedLostKey === null || parsedLateFee === null) {
      toast.error('Please enter valid numeric values for all fee fields.', { id: 'admin-lockers-settings-invalid' });
      return;
    }
    if (parsedRent < 0 || parsedDeposit < 0 || parsedLostKey < 0 || parsedLateFee < 0) {
      toast.error('Fees cannot be negative.', { id: 'admin-lockers-settings-invalid' });
      return;
    }
    if (parsedRent > 10000 || parsedDeposit > 10000 || parsedLostKey > 5000 || parsedLateFee > 1000) {
      toast.error('One or more fee values exceed the maximum allowed limit.', { id: 'admin-lockers-settings-invalid' });
      return;
    }

    setIsSaving(true);
    try {
      const ok = await onSavePolicy({
        monthlyRent: parsedRent,
        securityDeposit: parsedDeposit,
        lostKeyFee: parsedLostKey,
        lateFeePerDay: parsedLateFee,
        branchName,
        currency: currentPolicy.currency,
      });
      if (ok !== false) onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const rentPreview = parseFeeValue(monthlyRent) ?? 0;
  const depositPreview = parseFeeValue(securityDeposit) ?? 0;

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
              <KeyRound size={20} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-text-primary tracking-tight">
                Locker Rent &amp; Caution Deposit Settings
              </DialogTitle>
              <p className="text-xs text-text-secondary">
                Set monthly subscription fees, refundable security deposit, and lost key charges
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form id="locker-settings-form" onSubmit={handleSave} className="min-h-0 flex-1 overflow-y-auto p-6 space-y-5">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Quick Pricing Presets</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset(200, 500, 150, 20)}
                className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-text-secondary hover:text-text-primary hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                Standard ({formatAdminLockersMatrixCurrency(200, locale)}/mo · {formatAdminLockersMatrixCurrency(500, locale)} Dep)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(350, 750, 200, 30)}
                className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-text-secondary hover:text-text-primary hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                {t('presetProMetalBox', { rent: formatAdminLockersMatrixCurrency(350, locale), deposit: formatAdminLockersMatrixCurrency(750, locale) })}
              </button>
              <button
                type="button"
                onClick={() => applyPreset(150, 300, 100, 15)}
                className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-text-secondary hover:text-text-primary hover:border-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                {t('presetExamSpecial', { rent: formatAdminLockersMatrixCurrency(150, locale), deposit: formatAdminLockersMatrixCurrency(300, locale) })}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="locker-monthly-rent" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Wallet size={13} className="text-primary-text" aria-hidden="true" />
                <span>{t('monthlyLockerRentLabel', { currency: currencySymbol })}</span>
              </label>
              <input
                id="locker-monthly-rent"
                type="text"
                inputMode="decimal"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(sanitizeDecimalInput(e.target.value))}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono"
                required
              />
              <span className="text-xs text-text-secondary">Added to student&apos;s monthly desk subscription</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="locker-security-deposit" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-success-text" aria-hidden="true" />
                <span>{t('cautionDepositLabel', { currency: currencySymbol })}</span>
              </label>
              <input
                id="locker-security-deposit"
                type="text"
                inputMode="decimal"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(sanitizeDecimalInput(e.target.value))}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono"
                required
              />
              <span className="text-xs text-text-secondary">Returned upon locker key surrender at exit</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="locker-lost-key-fee" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <KeyRound size={13} className="text-warning-text" aria-hidden="true" />
                <span>{t('lostKeyChargeLabel', { currency: currencySymbol })}</span>
              </label>
              <input
                id="locker-lost-key-fee"
                type="text"
                inputMode="decimal"
                value={lostKeyFee}
                onChange={(e) => setLostKeyFee(sanitizeDecimalInput(e.target.value))}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono"
                required
              />
              <span className="text-xs text-text-secondary">Deducted if key is damaged or mislaid</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="locker-late-fee" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <AlertCircle size={13} className="text-danger-text" aria-hidden="true" />
                <span>{t('lateKeyFeeLabel', { currency: currencySymbol })}</span>
              </label>
              <input
                id="locker-late-fee"
                type="text"
                inputMode="decimal"
                value={lateFeePerDay}
                onChange={(e) => setLateFeePerDay(sanitizeDecimalInput(e.target.value))}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono"
                required
              />
              <span className="text-xs text-text-secondary">Charged per day after membership expiry</span>
            </div>
          </div>

          <div className="rounded-xl border border-border-focus bg-primary-subtle p-4 space-y-2">
            <span className="text-xs font-semibold text-primary-text flex items-center gap-1.5">
              <KeyRound size={13} aria-hidden="true" /> Admission Receipt Formula
            </span>
            <div className="text-xs text-text-primary flex items-center justify-between border-t border-border pt-2">
              <span>{t('firstAllotmentDueLabel')}</span>
              <strong className="text-success-text font-mono text-sm">{formatAdminLockersMatrixCurrency(rentPreview + depositPreview, locale)}</strong>
            </div>
            <div className="text-xs text-text-secondary">
              {t('cautionMoneyTrackedNote', { amount: formatAdminLockersMatrixCurrency(depositPreview, locale) })}
            </div>
          </div>

        </form>

        <div className="shrink-0 flex items-center justify-end gap-2.5 border-t border-border bg-card px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            form="locker-settings-form"
            disabled={isSaving}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save size={15} aria-hidden="true" />
            <span>{isSaving ? 'Saving...' : 'Save Policy Settings'}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminLockersMatrixSettingsModal;
