/** Responsibility: SuperadminLibrariesOverviewEmptyState; provides a localized, accessible empty-state message for libraries_overview lists. */
/** Data-Flow: owning feature collection/filter -> zero-result decision -> localized accessible empty state; no server write is inferred. */
'use client';

import { Inbox } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminLibrariesOverviewEmptyStateProps } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewEmptyStateTypes';

/**
 * Renders the empty collection state for libraries overview; it does not imply that a backend operation succeeded.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminLibrariesOverviewEmptyStateProps.
 */
export default function SuperadminLibrariesOverviewEmptyState({ filtered = false }: SuperadminLibrariesOverviewEmptyStateProps) {
  const tCopy = useTranslations('SUPERADMIN_LIBRARIES');
  return (
    <span role="status" aria-live="polite" data-testid="superadmin_libraries_overview-empty-state" className="inline-flex items-center justify-center gap-2 text-sm text-secondary">
      <Inbox aria-hidden="true" className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
      <span>{tCopy(filtered ? 'COPY.TABLE_EMPTY_FILTERED' : 'COPY.TABLE_EMPTY')}</span>
    </span>
  );
}
