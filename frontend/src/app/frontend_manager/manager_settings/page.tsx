import { redirect } from 'next/navigation';

export default function ManagerDomainIndexPage() {
  redirect('/manager/manager_settings/settings_branch_info');
}
