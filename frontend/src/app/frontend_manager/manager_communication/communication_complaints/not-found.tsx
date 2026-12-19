// RESPONSIBILITY: Branded not-found boundary for communication_complaints.

import { MANAGER_COMMUNICATION_COMPLAINTS_ROUTES } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tManagerUi = await getTranslations('manager.manager_complaints.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-xl font-semibold text-text-primary">{tManagerUi('invalid_view_title')}</h2>
      <p className="text-sm text-text-secondary">{tManagerUi('invalid_view_description')}</p>
      <Link
        href={MANAGER_COMMUNICATION_COMPLAINTS_ROUTES.root}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {tManagerUi('complaints')}
      </Link>
    </div>
  );
}
