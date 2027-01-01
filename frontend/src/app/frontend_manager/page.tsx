import { redirect } from 'next/navigation';

export default function FrontendManagerIndexPage() {
  redirect('/manager/manager_dashboard/dashboard_overview');
}

