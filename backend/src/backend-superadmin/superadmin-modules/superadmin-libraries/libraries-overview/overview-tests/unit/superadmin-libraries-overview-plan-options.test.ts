// RESPONSIBILITY: Unit test verifying SuperadminLibrariesOverviewPlanOptionsRepository computes live Admin/Manager entitlement previews & quotas.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminLibrariesOverviewPlanOptionsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-plan-options.repository.js';
import type { LibraryTx } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

test('Phase 2: plan-options repository returns live quotas (incl. seats/lockers) and portal module previews', async () => {
  const repo = new SuperadminLibrariesOverviewPlanOptionsRepository('library_os_master');
  const fakeTx: LibraryTx = {
    queryRunner: { isTransactionActive: true },
    async query(sql: string) {
      if (sql.includes('current_database() AS name')) {
        return [{ name: 'library_os_master', isolation: 'repeatable read' }];
      }
      if (sql.includes('FROM public.superadmin_saas_plans')) {
        return [
          {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'Starter Plan',
            tier_type: 'STARTER',
            currency: 'INR',
            monthly_minor: '99900',
            half_yearly_minor: null,
            yearly_minor: '999900',
            branch_limit: 2,
            member_limit: 200,
            admin_limit: 1,
            staff_limit: 4,
            seat_limit: 150,
            locker_limit: 40,
            free_trial: true,
            trial_days: 14,
            is_popular: false,
          },
        ];
      }
      if (sql.includes('FROM public.superadmin_features_overview_records')) {
        return [
          {
            module_id: 'mod_lockers',
            portal_scope: 'BOTH',
            parent_module_id: null,
            is_core: false,
            platform_default: true,
            starter_plan_allowed: false,
            professional_plan_allowed: true,
            enterprise_plan_allowed: true,
          },
        ];
      }
      return [];
    },
  };

  const plans = await repo.listActive(fakeTx);
  assert.equal(plans.length, 1);
  const starter = plans[0];
  assert.equal(starter.normalizedTier, 'Starter');
  assert.equal(starter.seatLimit, 150);
  assert.equal(starter.lockerLimit, 40);
  assert.ok(starter.adminModules.locked.some((m) => m.moduleId === 'admin:lockers-matrix'));
  assert.ok(starter.managerModules.locked.some((m) => m.moduleId === 'manager:lockers-management'));
  assert.ok(starter.adminModules.enabled.some((m) => m.moduleId === 'admin:dashboard-overview'));
  assert.ok(starter.managerModules.enabled.some((m) => m.moduleId === 'manager:finance-collect-fee'));
});
