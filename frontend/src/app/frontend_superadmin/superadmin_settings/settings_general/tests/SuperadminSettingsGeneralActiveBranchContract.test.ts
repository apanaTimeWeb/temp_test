// RESPONSIBILITY: Define source-level test coverage for settings general using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_settings/settings_general/tests/SuperadminSettingsGeneralActiveBranchContract.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const COMPONENTS = resolve(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_settings/settings_general/components',
);

describe('settings_general active-route branch contract', () => {
  it('renders only its active route branch locally', () => {
    const page = readFileSync(resolve(COMPONENTS, 'SuperadminSettingsGeneralPageClient.tsx'), 'utf8');
    expect(page).toContain('General');
    for (const sibling of ['APIs & Integrations', 'Maintenance Mode']) expect(page).not.toContain(`activeTab === '${sibling}'`);
  });
});
