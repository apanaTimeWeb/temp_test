import { MANAGER_ACCOUNTING_SAMPLE_ASSETS as FIXTURE_SOURCE } from '@/app/frontend_manager/manager_accounts_assets/assets_register/mocks/manager_assets_register_fixtures/ManagerAssetsRegisterAssetSampleFixtures';

export const MANAGER_ACCOUNTING_SAMPLE_ASSETS = FIXTURE_SOURCE.map((record) =>
  typeof record === 'object' && record !== null ? { ...record } : record,
);
