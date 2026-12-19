import '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_styles/ManagerAttendanceAbsenteeReportManager_absentee_report.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Absentee Report | Library OS',
  description: 'Identify consecutive absences, drop-out risk alerts, and student attendance logs',
};

export default function AbsenteeReportLayout({ children }: { children: React.ReactNode }) {
  return <div className="mgr-absentee-root">{children}</div>;
}
