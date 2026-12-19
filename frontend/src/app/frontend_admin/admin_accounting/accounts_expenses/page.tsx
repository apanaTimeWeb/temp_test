import AdminAccountsExpensesMain from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesMain';
import type { AdminAccountsExpensesRouteView } from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesPage';
import type { RouteSearchParams } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';

const first = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

export default async function AdminAccountsAssetsAccountsExpensesRoute({
  searchParams,
}: {
  searchParams?: Promise<RouteSearchParams>;
}) {
  const query = searchParams ? await searchParams : {};
  const rawView = first(query.view);
  const view: AdminAccountsExpensesRouteView =
    rawView === 'add' || rawView === 'expenses/add' ? 'add' : 'list';
  return <AdminAccountsExpensesMain view={view} />;
}
