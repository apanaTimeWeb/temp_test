import { ADMIN_SHIFTS_MANAGEMENT_ROUTES } from '@/app/frontend_admin/admin_shifts/shifts_management/config/admin_shifts_management.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const t = await getTranslations('ADMIN_SHIFTS');
  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-8 text-center"
      role="status"
    >
      <h2 className="text-base font-semibold text-text-primary">{t('notFoundTitle')}</h2>
      <p className="text-sm text-text-secondary max-w-md">{t('notFoundDescription')}</p>
      <Link
        href={ADMIN_SHIFTS_MANAGEMENT_ROUTES.ROOT}
        className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {t('notFoundBackToShifts')}
      </Link>
    </div>
  );
}
