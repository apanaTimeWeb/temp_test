// RESPONSIBILITY: Unit tests for CoreCronMatcher, CoreBackgroundSchedulerService, and CorePlanCapabilityService.
import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException } from '@nestjs/common';

import { CorePlanCapabilityService } from '@/core/feature-governance/core-plan-capability.service.js';
import { CoreBackgroundSchedulerService } from '@/core/scheduler/core-background-scheduler.service.js';
import { computeNextCronRunIso, matchesCronMinute } from '@/core/scheduler/core-cron-matcher.helper.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';

test('cron matcher matches exact UTC minute and computes next valid ISO run timestamp', () => {
  const exact = new Date('2026-12-25T02:00:00.000Z');
  assert.equal(matchesCronMinute('0 2 * * *', exact), true);
  assert.equal(matchesCronMinute('5 2 * * *', exact), false);
  assert.equal(matchesCronMinute('*/15 * * * *', new Date('2026-12-25T02:30:00.000Z')), true);
  assert.equal(computeNextCronRunIso('0 2 * * *', exact), '2026-12-26T02:00:00.000Z');
  assert.equal(computeNextCronRunIso('invalid cron'), null);
});

test('CoreBackgroundSchedulerService uses PG advisory lock and runs backup schedule + dunning + archive evaluation', async () => {
  const queries: string[] = [];
  const fakeDs = {
    isInitialized: true,
    async query(sql: string) {
      queries.push(sql);
      if (sql.includes('pg_try_advisory_lock')) return [{ acquired: true }];
      if (sql.includes("kind = 'SCHEDULE'")) {
        return [{ id: 'sched-1', name: 'Nightly', scope: 'FULL_PLATFORM', library_id: null, cron_expression: '10 * * * *' }];
      }
      if (sql.includes('superadmin_billing_failure_policies')) {
        return [{ max_retries: 3, retry_interval_hours: 24, auto_suspend_on_final_failure: true, grace_days_before_suspension: 7 }];
      }
      if (sql.includes('UPDATE public.superadmin_billing_invoices_records')) {
        return [{ id: 'inv-1', library_id: LIB_ID, retry_count: 3 }];
      }
      if (sql.includes('UPDATE public.superadmin_saas_subscriptions')) return [{ id: 'sub-1' }];
      if (sql.includes('FROM public.superadmin_retention_rules')) {
        return [{ id: 'r1', entity_type: 'AUDIT_LOGS', retention_period_days: 365 }];
      }
      return [];
    },
  };
  const scheduler = new CoreBackgroundSchedulerService(fakeDs as never);
  const report = await scheduler.runTick(new Date('2026-12-25T01:10:00.000Z'));
  assert.equal(report.skippedLocked, false);
  assert.equal(report.backupsEvaluated, 1);
  assert.equal(report.dunningRetried, 1);
  assert.equal(report.autoSuspended, 1);
  assert.ok(queries.some((q) => q.includes('pg_advisory_unlock')));

  const reportArchive = await scheduler.runTick(new Date('2026-12-25T01:15:00.000Z'));
  assert.equal(reportArchive.archiveRulesEvaluated, 1);
});

test('CorePlanCapabilityService enforces apiAccess, exportAccess, advancedReports, storageLimitBytes, and mod_* bundles', async () => {
  const svc = new CorePlanCapabilityService();
  const fakeExec = {
    async query(sql: string) {
      if (sql.includes('FROM public.libraries')) {
        return [{
          library_status: 'ACTIVE', subscription_status: 'ACTIVE', is_expired: false,
          plan_name: 'Starter', api_access: false, export_access: true, advanced_reports: false,
          backup_policy: 'WEEKLY', storage_limit_bytes: '1048576',
        }];
      }
      if (sql.includes('superadmin_features_overview_records')) {
        return [{ module_id: 'mod_export_import', platform_default: false, override_status: null }];
      }
      return [];
    },
  };

  await assert.rejects(() => svc.assertCapability(fakeExec, LIB_ID, 'apiAccess'), ForbiddenException);
  await assert.rejects(() => svc.assertCapability(fakeExec, LIB_ID, 'exportAccess'), ForbiddenException);
  await assert.rejects(() => svc.assertCapability(fakeExec, LIB_ID, 'advancedReports'), ForbiddenException);
  await assert.rejects(() => svc.assertStorageWithinLimit(fakeExec, LIB_ID, 900_000n, 200_000n), ForbiddenException);
  await svc.assertStorageWithinLimit(fakeExec, LIB_ID, 500_000n, 100_000n);
});
