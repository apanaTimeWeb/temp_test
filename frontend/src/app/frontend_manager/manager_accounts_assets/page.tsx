import { redirect } from 'next/navigation';

export default function ManagerDomainIndexPage() {
  redirect('/manager/manager_accounts_assets/accounts_expenses');
}
