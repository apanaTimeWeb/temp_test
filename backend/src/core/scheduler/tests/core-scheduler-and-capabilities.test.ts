// RESPONSIBILITY: Unit tests for CoreCronMatcher, CoreBackgroundSchedulerService, and CorePlanCapabilityService.
import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException } from '@nestjs/common';

import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { CorePlanCapabilityService } from '@/core/feature-governance/core-plan-capability.service.js';
import { CoreBackgroundSchedulerService } from '@/core/scheduler/core-background-scheduler.service.js';
import { computeNextCronRunIso, matchesCronMinute } from '@/core/scheduler/core-cron-matcher.helper.js';
import { runMemberAutoSuspendSweep } from '@/core/scheduler/core-member-auto-suspend-sweep.helper.js';
import {
  runScheduledArchiveEvaluation,
  runScheduledAutoInvoiceSweep,
} from '@/core/scheduler/core-scheduler-sweeps.helper.js';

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
  let runnerReleased = false;
  const runQuery = async (sql: string) => {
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
  };
  const fakeDs = {
    isInitialized: true,
    query: runQuery,
    transaction: async <T>(fn: (em: { query: typeof runQuery }) => Promise<T>) => fn({ query: runQuery }),
    createQueryRunner: () => ({
      connect: async () => undefined,
      query: runQuery,
      release: async () => { runnerReleased = true; },
    }),
  };
  const scheduler = new CoreBackgroundSchedulerService(fakeDs as never);
  const report = await scheduler.runTick(new Date('2026-12-25T01:10:00.000Z'));
  assert.equal(report.skippedLocked, false);
  assert.equal(report.backupsEvaluated, 1);
  assert.equal(report.dunningRetried, 1);
  assert.equal(report.autoSuspended, 1);
  assert.equal(runnerReleased, true);
  assert.ok(queries.some((q) => q.includes('pg_advisory_unlock')));

  const reportArchive = await scheduler.runTick(new Date('2026-12-25T01:15:00.000Z'));
  assert.equal(reportArchive.archiveRulesEvaluated, 1);
  assert.equal(reportArchive.dunningRetried, 0);
});

test('CoreBackgroundSchedulerService retries failed sweep bucket on the next tick', async () => {
  let dunningCalls = 0;
  let shouldFailDunning = true;
  const runQuery = async (sql: string) => {
    if (sql.includes('pg_try_advisory_lock')) return [{ acquired: true }];
    if (sql.includes("kind = 'SCHEDULE'")) return [];
    if (sql.includes('superadmin_billing_failure_policies')) {
      if (sql.includes('max_retries')) {
        dunningCalls += 1;
        if (shouldFailDunning) throw new Error('TRANSIENT_DB_BLIP');
        return [{ max_retries: 3, retry_interval_hours: 24, auto_suspend_on_final_failure: false }];
      }
      return [{ grace_days_before_suspension: 7 }];
    }
    if (sql.includes('UPDATE public.superadmin_billing_invoices_records')) return [{ id: 'inv-1', library_id: LIB_ID, retry_count: 1 }];
    return [];
  };
  const fakeDs = {
    isInitialized: true,
    query: runQuery,
    transaction: async <T>(fn: (em: { query: typeof runQuery }) => Promise<T>) => fn({ query: runQuery }),
    createQueryRunner: () => ({ connect: async () => undefined, query: runQuery, release: async () => undefined }),
  };
  const scheduler = new CoreBackgroundSchedulerService(fakeDs as never);
  const ts = new Date('2026-12-25T01:10:00.000Z');

  const firstReport = await scheduler.runTick(ts);
  assert.equal(firstReport.dunningRetried, 0);
  shouldFailDunning = false;
  const retryReport = await scheduler.runTick(new Date('2026-12-25T01:11:00.000Z'));
  assert.equal(retryReport.dunningRetried, 1);
  assert.equal(dunningCalls, 2);

  // Once succeeded, subsequent tick in the same hour bucket skips dunning
  const dedupedReport = await scheduler.runTick(new Date('2026-12-25T01:12:00.000Z'));
  assert.equal(dedupedReport.dunningRetried, 0);
  assert.equal(dunningCalls, 2);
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

test('runMemberAutoSuspendSweep stamps status_changed_at = clock_timestamp() on suspension', async () => {
  const queries: string[] = [];
  const fakeManager = {
    query: async (sql: string) => {
      queries.push(sql);
      if (sql.includes('WITH tenant_tz AS')) return [{ id: '22222222-2222-4222-8222-222222222222', released_seat_id: null }];
      return [];
    },
  };
  const fakeDs = {
    query: async (sql: string) => {
      queries.push(sql);
      if (sql.includes('FROM public.admin_auto_suspend_rules')) {
        return [{
          id: '33333333-3333-4333-8333-333333333333',
          library_id: LIB_ID,
          branch_id: '44444444-4444-4444-8444-444444444444',
          overdue_grace_days: 7,
          max_consecutive_absent_days: 14,
          release_seat_on_suspend: false,
        }];
      }
      return [];
    },
    transaction: async <T>(cb: (m: typeof fakeManager) => Promise<T>) => cb(fakeManager),
  };
  const suspended = await runMemberAutoSuspendSweep(fakeDs as never);
  assert.equal(suspended, 1);
  const sweepSql = queries.find((q) => q.includes('WITH tenant_tz AS')) ?? '';
  assert.match(sweepSql, /status_changed_at\s*=\s*clock_timestamp\(\)/);
});

test('runScheduledAutoInvoiceSweep uses inter-state IGST when tenant state differs from platform state and writes audit + outbox', async () => {
  const executed: Array<{ sql: string; params?: unknown[] }> = [];
  const runSweepQuery = async (sql: string, params?: unknown[]) => {
    executed.push({ sql, params });
    if (sql.includes('superadmin_billing_failure_policies')) return [{ grace_days_before_suspension: 7 }];
    if (sql.includes('superadmin_settings_general_records')) {
      return [{ platform_state: 'Delhi', cgst_rate: '9', sgst_rate: '9', igst_rate: '18' }];
    }
    if (sql.includes('FROM public.superadmin_saas_subscriptions s')) {
      return [{
        sub_id: '55555555-5555-4555-8555-555555555555',
        library_id: LIB_ID,
        lib_name: 'Alpha Library',
        legal_business_name: 'Alpha Pvt Ltd',
        address: '1 Main Rd',
        city: 'Mumbai',
        state: 'Maharashtra',
        postal_code: '400001',
        tax_registration_number: '27AABCU9603R1ZM',
        contact_email: 'owner@alpha.test',
        contact_phone: '9876543210',
        billing_cycle: 'MONTHLY',
        minor: '100000',
        plan_name: 'Pro',
      }];
    }
    if (sql.includes('INSERT INTO public.superadmin_billing_invoices_records')) return [{ id: 'inv-1' }];
    return [];
  };
  const fakeDs = {
    query: runSweepQuery,
    transaction: async <T>(fn: (tx: { query: typeof runSweepQuery }) => Promise<T>) => fn({ query: runSweepQuery }),
  };
  const created = await runScheduledAutoInvoiceSweep(fakeDs as never, new Date('2026-12-25T00:05:00.000Z'));
  assert.equal(created, 1);
  const invCall = executed.find((e) => e.sql.includes('INSERT INTO public.superadmin_billing_invoices_records'));
  assert.ok(invCall);
  assert.equal(invCall.params?.[11], 0); // cgst
  assert.equal(invCall.params?.[12], 0); // sgst
  assert.equal(invCall.params?.[13], 180); // igst = 18% of 1000
  assert.equal(invCall.params?.[14], 'inter');
  assert.equal(invCall.params?.[15], '27AABCU9603R1ZM');
  assert.ok(executed.some((e) => e.sql.includes('BILLING.INVOICE.AUTO_GENERATED')));
  assert.ok(executed.some((e) => e.sql.includes('BILLING.INVOICE.CREATED')));
});

test('CoreBackgroundSchedulerService runs real backup callback and invokes onTenantSuspended hook', async () => {
  const executed: string[] = [];
  const suspendedTenants: string[] = [];
  const runQuery = async (sql: string) => {
    executed.push(sql);
    if (sql.includes('pg_try_advisory_lock')) return [{ acquired: true }];
    if (sql.includes("kind = 'SCHEDULE'")) {
      return [{ id: 'sched-99', name: 'Hourly', scope: 'FULL_PLATFORM', library_id: null, cron_expression: '10 * * * *' }];
    }
    if (sql.includes('superadmin_billing_failure_policies')) {
      return [{ max_retries: 2, retry_interval_hours: 24, auto_suspend_on_final_failure: true }];
    }
    if (sql.includes('UPDATE public.superadmin_billing_invoices_records')) {
      return [{ id: 'inv-9', library_id: LIB_ID, retry_count: 2 }];
    }
    if (sql.includes('UPDATE public.superadmin_saas_subscriptions')) return [{ id: 'sub-9' }];
    return [];
  };
  const fakeDs = {
    isInitialized: true,
    query: runQuery,
    transaction: async <T>(fn: (em: { query: typeof runQuery }) => Promise<T>) => fn({ query: runQuery }),
    createQueryRunner: () => ({ connect: async () => undefined, query: runQuery, release: async () => undefined }),
  };
  const scheduler = new CoreBackgroundSchedulerService(fakeDs as never, {
    onBackupScheduleDue: async () => ({
      status: 'COMPLETED',
      executionId: '66666666-6666-4666-8666-666666666666',
      sizeBytes: 4096,
      sha256Checksum: 'abc123',
      storageLocation: 'platform/backups/66666666-6666-4666-8666-666666666666.dump',
      totalRecords: 120,
      durationSeconds: 2,
    }),
    onTenantSuspended: async (id) => {
      suspendedTenants.push(id);
    },
  });
  const report = await scheduler.runTick(new Date('2026-12-25T01:10:00.000Z'));
  assert.equal(report.backupsEvaluated, 1);
  assert.equal(report.autoSuspended, 1);
  assert.deepEqual(suspendedTenants, [LIB_ID]);
  assert.ok(executed.some((q) => q.includes("INSERT INTO public.superadmin_backup_operations_records")));
  assert.ok(executed.some((q) => q.includes('SUBSCRIPTIONS.SUBSCRIPTION.AUTO_SUSPENDED')));
});

test('runScheduledArchiveEvaluation evaluates UI-managed archival policy rules table and legacy table', async () => {
  const executed: string[] = [];
  const fakeDs = {
    query: async (sql: string) => {
      executed.push(sql);
      if (sql.includes("id LIKE 'rule:%'")) {
        return [{ id: 'rule:1', entity_type: 'SECURITY_AUDIT_TRAILS', archive_after_days: 90 }];
      }
      if (sql.includes('FROM public.audit_logs WHERE occurred_at')) return [{ cnt: 12 }];
      if (sql.includes('FROM public.superadmin_retention_rules')) return [{ id: 'legacy-1', entity_type: 'AUDIT', retention_period_days: 365 }];
      return [{ cnt: 1 }];
    },
  };
  const count = await runScheduledArchiveEvaluation(fakeDs as never, new Date('2026-12-25T01:15:00.000Z'));
  assert.equal(count, 2);
  assert.ok(executed.some((q) => q.includes("UPDATE public.superadmin_data_archival_policies_records SET last_run_at")));
  assert.ok(executed.some((q) => q.includes('ARCHIVE.RETENTION.EVALUATED')));
});

test('CorePlanCapabilityGuard enforces exportAccess fail-closed and allows enabled plans', async () => {
  const svc = new CorePlanCapabilityService();
  let exportAllowed = true;
  const fakeDs = {
    isInitialized: true,
    query: async (sql: string) => {
      if (sql.includes('FROM public.libraries')) {
        return [{ library_status: 'ACTIVE', subscription_status: 'ACTIVE', is_expired: false, plan_name: 'Pro', export_access: exportAllowed }];
      }
      return [];
    },
  };
  const reflector = { getAllAndOverride: () => 'exportAccess' };
  const guard = new CorePlanCapabilityGuard(reflector as never, svc, fakeDs as never);
  const ctx = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ tenantContext: { libraryId: LIB_ID } }) }),
  };

  assert.equal(await guard.canActivate(ctx as never), true);
  exportAllowed = false;
  await assert.rejects(() => guard.canActivate(ctx as never), ForbiddenException);
});
