import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Monthly Attendance History | Library OS',
  description: 'Review month-wise student attendance registers, study hours, and individual calendar logs',
};

export default function MonthlyAttendanceHistoryLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-page text-text-primary">{children}</div>;
}
