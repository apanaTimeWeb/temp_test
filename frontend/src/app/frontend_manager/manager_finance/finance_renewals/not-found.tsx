import { MANAGER_FINANCE_RENEWALS_ROUTES } from '@/app/frontend_manager/manager_finance/finance_renewals/config/manager_finance_renewals.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tManagerUi = await getTranslations('manager.manager_renewals.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-xl font-semibold text-text-primary">{tManagerUi('renewals')}</h2>
      <p className="text-sm text-text-secondary">{tManagerUi('track_upcoming_and_overdue_membership_renewals')}</p>
      <Link
        href={MANAGER_FINANCE_RENEWALS_ROUTES.RENEWALS}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tManagerUi('renewals')}
      </Link>
    </div>
  );
}
