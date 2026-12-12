// RESPONSIBILITY: Define source-level test coverage for libraries overview using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_libraries/libraries_overview/tests/SuperadminLibrariesOverviewCanonicalWorkflowRouteContract.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES as __SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const EXPECTED_WORKFLOW_VIEWS = ["facility_asset_maintenance", "facility_asset_registry", "facility_maintenance_work_orders", "facility_power_management", "library_capacity_analysis", "library_capacity_gap_filling", "library_capacity_scaling_recommendations", "library_offline_operations", "library_shift_gap_analysis", "library_waitlist_automation"] as const;
const CANONICAL_OWNER_ROUTE = '/superadmin/superadmin_libraries/libraries_overview';

describe('superadmin_libraries/libraries_overview canonical workflow route contract', () => {
  it('keeps each migrated workflow inside the canonical leaf URL', () => {
    const routes = Object.values(__SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES.SUPERADMIN_LIBRARIES_OVERVIEW_WORKFLOW_URLS);
    expect(routes).toHaveLength(EXPECTED_WORKFLOW_VIEWS.length);
    for (const route of routes) {
      expect(route.startsWith(`${CANONICAL_OWNER_ROUTE}?view=`)).toBe(true);
      expect(route.match(/\?view=/g)).toHaveLength(1);
    }
  });

  it('dispatches every declared workflow view from the canonical page', () => {
    const source = readFileSync(resolve(__dirname, '../page.tsx'), 'utf8');
    for (const view of EXPECTED_WORKFLOW_VIEWS) {
      expect(source).toContain(`view === '${view}'`);
    }
  });
});
