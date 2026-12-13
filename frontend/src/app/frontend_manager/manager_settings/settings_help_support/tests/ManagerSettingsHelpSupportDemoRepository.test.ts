import { MANAGER_HELP_SUPPORT_TABS } from '@/app/frontend_manager/manager_settings/settings_help_support/constants/ManagerSettingsHelpSupportConstants';
import { MANAGER_HELP_SUPPORT_SAMPLE_TICKETS } from '@/app/frontend_manager/manager_settings/settings_help_support/mocks/manager_settings_help_support_fixtures/ManagerSettingsHelpSupportSampleFixtures';
import { describe, expect, it } from 'vitest';

describe('ManagerSettingsHelpSupportConstants & Fixtures', () => {
  it('exposes valid help support tabs and test fixtures', () => {
    expect(MANAGER_HELP_SUPPORT_TABS.length).toBeGreaterThanOrEqual(2);
    expect(MANAGER_HELP_SUPPORT_SAMPLE_TICKETS[0]?.id).toBe('TCK-001');
  });
});
