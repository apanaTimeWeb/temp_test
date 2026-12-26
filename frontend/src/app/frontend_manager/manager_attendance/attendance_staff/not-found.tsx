import { MANAGER_ATTENDANCE_STAFF_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_staff/config/manager_attendance_staff.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function ManagerAttendanceStaffNotFound() {
  const t = await getTranslations('manager.manager_attendance_staff');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-xl font-semibold text-text-primary">{t('states.not_found_title')}</h2>
      <p className="text-sm text-text-secondary">{t('states.not_found_body')}</p>
      <Link
        href={MANAGER_ATTENDANCE_STAFF_ROUTES.root}
        className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {t('title')}
      </Link>
    </div>
  );
}
