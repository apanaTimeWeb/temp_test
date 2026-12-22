import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard Overview | Library OS',
  description: 'Executive overview, branch KPI analytics, operational quick actions, and branch performance metrics',
};

export default function ManagerDashboardOverviewLayout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}
