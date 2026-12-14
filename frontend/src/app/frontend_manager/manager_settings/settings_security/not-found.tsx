import { MANAGER_SETTINGS_SECURITY_ROUTES } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tManagerUi = await getTranslations('manager.manager_settings_security.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-xl font-semibold text-text-primary">{tManagerUi('title')}</h2>
      <p className="text-sm text-text-secondary">{tManagerUi('subtitle')}</p>
      <Link
        href={MANAGER_SETTINGS_SECURITY_ROUTES.root}
        className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tManagerUi('title')}
      </Link>
    </div>
  );
}
