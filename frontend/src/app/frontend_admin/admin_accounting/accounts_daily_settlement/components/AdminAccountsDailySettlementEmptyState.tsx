// components/AdminAccountsDailySettlementEmptyState.tsx
'use client';
import AdminEmptyState from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState';
import { ReceiptText } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  onResetFilters?: () => void;
}

export function AdminAccountsDailySettlementEmptyState({ onResetFilters }: Props) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.EMPTY');
  const tFilters = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.FILTERS');

  return (
    <AdminEmptyState
      icon={ReceiptText}
      title={t('TITLE')}
      description={t('DESCRIPTION')}
      action={
        onResetFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            {tFilters('CLEAR_FILTERS')}
          </button>
        ) : undefined
      }
    />
  );
}

export default AdminAccountsDailySettlementEmptyState;

