'use client';
// RESPONSIBILITY: Accessible Delete/Reverse action button for unredeemed referral rows.

import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceReferralsDeleteButtonProps {
  referrer: AdminFinanceDemoReferrer;
  disabled?: boolean;
  onDelete?: (referrer: AdminFinanceDemoReferrer) => void;
  testId: string;
}

export function AdminFinanceReferralsDeleteButton({
  referrer,
  disabled = false,
  onDelete,
  testId,
}: AdminFinanceReferralsDeleteButtonProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  if (referrer.redeemed > 0 || !onDelete) return null;
  const label = `${t('DELETE_BTN')} ${referrer.name}`;
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={() => onDelete(referrer)}
      title={label}
      aria-label={label}
      className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border border-danger bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity disabled:opacity-50 cursor-pointer"
    >
      <Trash2 size={13} aria-hidden="true" />
      <span>{t('DELETE_BTN')}</span>
    </button>
  );
}

export default AdminFinanceReferralsDeleteButton;
