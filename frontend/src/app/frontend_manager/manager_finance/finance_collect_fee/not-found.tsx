import { MANAGER_FINANCE_COLLECT_FEE_ROUTES } from '@/app/frontend_manager/manager_finance/finance_collect_fee/config/manager_finance_collect_fee.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tManagerUi = await getTranslations('manager.manager_collect_fee.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-xl font-semibold text-text-primary">{tManagerUi('collect_fee')}</h2>
      <p className="text-sm text-text-secondary">{tManagerUi('payment_details')}</p>
      <Link
        href={MANAGER_FINANCE_COLLECT_FEE_ROUTES.COLLECT_FEE}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tManagerUi('collect_fee')}
      </Link>
    </div>
  );
}
