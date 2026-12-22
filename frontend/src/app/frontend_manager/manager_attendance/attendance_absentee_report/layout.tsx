import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Absentee Report | Library OS',
  description: 'Identify consecutive absences, drop-out risk alerts, and student attendance logs',
};

export default function AbsenteeReportLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-page text-text-primary">{children}</div>;
}
