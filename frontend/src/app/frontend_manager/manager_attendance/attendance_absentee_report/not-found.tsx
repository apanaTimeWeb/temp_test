import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/config/manager_attendance_absentee_report.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tUi = await getTranslations('manager.manager_absentee_report.ui');
  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center"
      role="status"
    >
      <h2 className="text-xl font-semibold text-text-primary">{tUi('not_found_title')}</h2>
      <p className="text-sm text-text-secondary">{tUi('not_found_description')}</p>
      <Link
        href={MANAGER_ATTENDANCE_ABSENTEE_REPORT_ROUTES.absenteeReport}
        className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {tUi('absentee_report_23bf56')}
      </Link>
    </div>
  );
}
