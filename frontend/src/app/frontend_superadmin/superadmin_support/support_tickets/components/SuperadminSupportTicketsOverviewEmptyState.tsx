/** Responsibility: SuperadminSupportTicketsOverviewEmptyState; provides a localized, accessible empty-state message for support_tickets lists. */
/** Data-Flow: owning feature collection/filter -> zero-result decision -> localized accessible empty state; no server write is inferred. */
'use client';

import { Inbox } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminSupportTicketsOverviewEmptyStateProps } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewEmptyStateTypes';

/**
 * Renders the empty collection state for support tickets; it does not imply that a backend operation succeeded.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminSupportTicketsOverviewEmptyStateProps.
 */
export default function SuperadminSupportTicketsOverviewEmptyState({ filtered = false }: SuperadminSupportTicketsOverviewEmptyStateProps) {
  const tCopy = useTranslations('SUPERADMIN_SUPPORT_TICKETS');
  return (
    <span role="status" aria-live="polite" data-testid="superadmin_support_overview-empty-state" className="inline-flex items-center justify-center gap-2 text-sm text-text-secondary">
      <Inbox aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>{tCopy(filtered ? 'COPY.TABLE_EMPTY_FILTERED' : 'COPY.TABLE_EMPTY')}</span>
    </span>
  );
}
