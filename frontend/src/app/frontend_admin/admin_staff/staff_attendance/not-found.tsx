import { ADMIN_STAFF_ATTENDANCE_ROUTES } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.url_config';
import { FileQuestion } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const t = await getTranslations('ADMIN_NAVIGATION');

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center" role="status">
      <div className="mb-4 rounded-2xl border border-border bg-card p-4 text-text-secondary">
        <FileQuestion size={32} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold text-text-primary">{t('ROUTE_ERROR_TITLE')}</h2>
      <p className="mt-2 max-w-md text-sm text-text-secondary">{t('ROUTE_ERROR_DESCRIPTION')}</p>
      <Link
        href={ADMIN_STAFF_ATTENDANCE_ROUTES.INDEX}
        className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
      >
        {t('SUBMODULE_STAFF_ATTENDANCE')}
      </Link>
    </div>
  );
}
