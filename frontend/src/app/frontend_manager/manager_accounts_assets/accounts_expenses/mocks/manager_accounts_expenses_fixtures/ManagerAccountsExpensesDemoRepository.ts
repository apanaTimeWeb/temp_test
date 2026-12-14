import { MANAGER_ACCOUNTING_SAMPLE_ASSETS as FIXTURE_SOURCE } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/mocks/manager_accounts_expenses_fixtures/ManagerAccountsExpensesAssetSampleFixtures';

export const MANAGER_ACCOUNTING_SAMPLE_ASSETS = FIXTURE_SOURCE.map((record) =>
  typeof record === 'object' && record !== null ? { ...record } : record,
);
