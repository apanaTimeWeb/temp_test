import { redirect } from 'next/navigation';

export default function ManagerDomainIndexPage() {
  redirect('/manager/manager_finance/finance_collect_fee');
}
