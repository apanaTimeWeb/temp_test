'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export interface AdminFinanceSecurityDepositsEmptyStateProps {
  children?: ReactNode;
  className?: string;
  testId?: string;
}

export function AdminFinanceSecurityDepositsEmptyState({
  children,
  className = 'flex flex-col items-center justify-center p-8 text-center text-text-secondary',
  testId = 'admin_finance_security_deposits-empty-state',
}: AdminFinanceSecurityDepositsEmptyStateProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  return (
    <div className={className} data-testid={testId}>
      {children || <p>{t('NO_RECORDS')}</p>}
    </div>
  );
}
