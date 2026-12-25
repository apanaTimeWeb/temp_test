import { ADMIN_MEMBERS_BLACKLIST_ROUTES } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const t = await getTranslations('ADMIN_BLACKLIST');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center rounded-2xl border border-border bg-card shadow-card" role="status">
      <h2 className="text-base font-semibold text-text-primary">{t('NOT_FOUND_TITLE')}</h2>
      <p className="text-sm text-text-secondary max-w-md break-words">{t('NOT_FOUND_DESCRIPTION')}</p>
      <Link
        href={ADMIN_MEMBERS_BLACKLIST_ROUTES.ROOT}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('NOT_FOUND_BACK_TO_BLACKLIST')}
      </Link>
    </div>
  );
}
