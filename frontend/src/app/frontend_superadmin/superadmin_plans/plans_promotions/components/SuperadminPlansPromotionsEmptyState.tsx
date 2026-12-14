/** Responsibility: SuperadminPlansPromotionsEmptyState; provides a localized, accessible empty-state message for the plans_promotions preview list. */
/** Data-Flow: owning feature collection/filter -> zero-result decision -> localized accessible empty state; no server write is inferred. */
'use client';

import { Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminPlansPromotionsEmptyStateProps } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsEmptyStateTypes';

/**
 * Renders the empty collection state for plans promotions; it does not imply that a backend operation succeeded.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminPlansPromotionsEmptyStateProps.
 */
export default function SuperadminPlansPromotionsEmptyState({ filtered = false }: SuperadminPlansPromotionsEmptyStateProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  return (
    <div role="status" aria-live="polite" data-testid="superadmin-plans-promotions-empty-state" className="flex flex-col items-center justify-center p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text mb-3 shadow-xs">
        <Tag aria-hidden="true" className="h-6 w-6" />
      </div>
      <p className="text-sm font-semibold text-text-secondary">
        {tCopy(filtered ? 'COPY.TABLE_EMPTY_FILTERED' : 'COPY.TABLE_EMPTY')}
      </p>
    </div>
  );
}
