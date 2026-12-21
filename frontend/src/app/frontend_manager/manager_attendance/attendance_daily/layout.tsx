import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Daily Attendance | Library OS',
  description: 'Track real-time student check-ins, check-outs, shifts, and attendance registry',
};

export default function DailyAttendanceLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-page text-text-primary">{children}</div>;
}
