'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export interface AdminFinanceAutoSuspendEmptyStateProps {
  children?: ReactNode;
  className?: string;
  testId?: string;
}

export function AdminFinanceAutoSuspendEmptyState({
  children,
  className = 'flex flex-col items-center justify-center p-8 text-center text-text-secondary',
  testId = 'admin_finance_auto_suspend-empty-state',
}: AdminFinanceAutoSuspendEmptyStateProps) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  return (
    <div className={className} data-testid={testId}>
      {children || <p>{typeof t.has === 'function' && t.has('NO_STUDENTS_FOUND') ? t('NO_STUDENTS_FOUND') : 'No records found.'}</p>}
    </div>
  );
}
