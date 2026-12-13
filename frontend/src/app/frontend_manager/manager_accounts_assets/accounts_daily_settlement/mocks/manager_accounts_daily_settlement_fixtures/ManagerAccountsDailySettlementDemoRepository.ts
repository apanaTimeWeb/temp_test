import { MANAGER_ACCOUNTING_SAMPLE_ASSETS as FIXTURE_SOURCE } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/mocks/manager_accounts_daily_settlement_fixtures/ManagerAccountsDailySettlementAssetSampleFixtures';

export const MANAGER_ACCOUNTING_SAMPLE_ASSETS = FIXTURE_SOURCE.map((record) =>
  typeof record === 'object' && record !== null ? { ...record } : record,
);
