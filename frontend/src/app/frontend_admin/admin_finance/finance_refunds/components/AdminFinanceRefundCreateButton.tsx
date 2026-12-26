'use client';
// RESPONSIBILITY: Compact trigger + modal wrapper for creating a refund claim (keeps Page.tsx <= 300L).

import { AdminFinanceRefundCreateModal } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundCreateModal';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export function AdminFinanceRefundCreateButton({ onSuccess }: { onSuccess: () => void }) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const { branches, selectedBranchId } = useAdminBranch();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-testid="admin-finance-refunds-create-btn" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
        <Plus size={14} aria-hidden="true" /> {tl('REF_CREATE_BTN', 'Create Refund')}
      </button>
      <AdminFinanceRefundCreateModal isOpen={open} defaultBranchId={selectedBranchId} branches={branches} onClose={() => setOpen(false)} onSuccess={onSuccess} />
    </>
  );
}
