import adminShellEn from '@/app/frontend_admin/admin_navigation/navigation_shell/locales/admin_shell_en.json';
import messagesEn from '@/app/frontend_admin/admin_staff/staff_attendance/locales/admin_staff_attendance_en.json';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  locale?: string;
}

export function AdminStaffAttendanceHarness({ children, locale = 'en' }: Props) {
  return (
    <NextIntlClientProvider locale={locale} messages={{ ...adminShellEn, ADMIN_STAFF_ATTENDANCE: messagesEn }}>
      <div data-testid="admin-staff-attendance-harness">
        {children}
      </div>
    </NextIntlClientProvider>
  );
}

export default AdminStaffAttendanceHarness;

