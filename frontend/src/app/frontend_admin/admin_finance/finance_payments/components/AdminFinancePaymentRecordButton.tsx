'use client';
// RESPONSIBILITY: Compact trigger + modal wrapper for recording a manual fee payment (keeps Page.tsx <= 300L).

import { AdminFinancePaymentRecordModal } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentRecordModal';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export function AdminFinancePaymentRecordButton({ onSuccess }: { onSuccess: () => void }) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const { branches, selectedBranchId } = useAdminBranch();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-testid="admin-finance-payments-record-btn" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
        <Plus size={15} aria-hidden="true" /> {tl('PAY_RECORD_BTN', 'Record Payment')}
      </button>
      <AdminFinancePaymentRecordModal isOpen={open} defaultBranchId={selectedBranchId} branches={branches} onClose={() => setOpen(false)} onSuccess={onSuccess} />
    </>
  );
}
