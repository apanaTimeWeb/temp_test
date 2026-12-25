'use client';
// RESPONSIBILITY: Confirmation dialog for reversing & soft-deleting an unredeemed referral bonus record.

import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { formatAdminFinanceCurrency } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/AdminFinanceReferralsFormat';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceReferralsDeleteModalProps {
  referrer: AdminFinanceDemoReferrer | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: (referrer: AdminFinanceDemoReferrer) => Promise<boolean>;
}

export function AdminFinanceReferralsDeleteModal({
  referrer,
  isDeleting = false,
  onCancel,
  onConfirm,
}: AdminFinanceReferralsDeleteModalProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');

  const handleConfirm = async () => {
    if (!referrer || isDeleting) return;
    const ok = await onConfirm(referrer);
    if (ok) onCancel();
  };

  return (
    <Dialog open={Boolean(referrer)} onOpenChange={(open) => { if (!open && !isDeleting) onCancel(); }}>
      <DialogContent className="space-y-4">
        <DialogTitle>{t('DELETE_TITLE')}</DialogTitle>
        <DialogDescription>
          {referrer
            ? t('DELETE_DESC', {
                name: referrer.name,
                amount: formatAdminFinanceCurrency(referrer.bonusEarned, referrer.currency ?? 'INR'),
              })
            : ''}
        </DialogDescription>
        <DialogFooter className="gap-2">
          <button
            type="button"
            data-testid="admin_finance-referral-delete-cancel"
            disabled={isDeleting}
            onClick={onCancel}
            className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 cursor-pointer"
          >
            {t('CANCEL_BTN')}
          </button>
          <button
            type="button"
            data-testid="admin_finance-referral-delete-confirm"
            disabled={isDeleting}
            onClick={() => void handleConfirm()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
            <span>{isDeleting ? t('DELETING_BTN') : t('DELETE_CONFIRM_BTN')}</span>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AdminFinanceReferralsDeleteModal;
