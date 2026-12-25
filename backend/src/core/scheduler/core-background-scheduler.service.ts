// RESPONSIBILITY: Zero-dependency, PG advisory-locked background scheduler executing Backup Schedules, Billing Auto-Invoice/Dunning, and Archive Retention evaluations.
// FLOW: main.ts (SCHEDULER_ENABLED=true) -> CoreBackgroundSchedulerService -> PostgreSQL (single-instance advisory lock)

import { randomUUID } from 'node:crypto';
import type { DataSource, QueryRunner } from 'typeorm';

import { computeNextCronRunIso, matchesCronMinute } from '@/core/scheduler/core-cron-matcher.helper.js';
import { runBlacklistExpirySweep } from '@/core/scheduler/core-blacklist-expiry-sweep.helper.js';
import { runMemberAutoSuspendSweep } from '@/core/scheduler/core-member-auto-suspend-sweep.helper.js';

export interface SchedulerTickReport {
  readonly ranAt: string;
  readonly skippedLocked: boolean;
  readonly backupsEvaluated: number;
  readonly dunningRetried: number;
  readonly autoSuspended: number;
  readonly memberAutoSuspended?: number;
  readonly blacklistExpired?: number;
  readonly autoInvoicesCreated: number;
  readonly archiveRulesEvaluated: number;
}

const ADVISORY_LOCK_KEY = 'libraryos:core_background_scheduler';

export class CoreBackgroundSchedulerService {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private readonly lastRunUtcDate = new Map<string, string>();

  constructor(
    private readonly dataSource: DataSource,
    private readonly options: {
      readonly intervalMs?: number;
      readonly onLog?: (level: 'log' | 'warn', message: string) => void;
    } = {},
  ) {}

  private log(level: 'log' | 'warn', msg: string): void {
    this.options.onLog?.(level, msg);
  }

  start(): void {
    if (this.timer) return;
    const intervalMs = Math.max(15_000, this.options.intervalMs ?? 60_000);
    this.timer = setInterval(() => {
      void this.runTick(new Date()).catch((err: unknown) => {
        this.log('warn', `SCHEDULER.TICK.FAILED:${err instanceof Error ? err.message : 'unknown'}`);
      });
    }, intervalMs);
    this.timer.unref?.();
    this.log('log', `SCHEDULER.STARTED intervalMs=${intervalMs}`);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.log('log', 'SCHEDULER.STOPPED');
    }
  }

  private async runOncePerBucket<T>(
    sweepKey: string,
    bucket: string,
    due: boolean,
    fallback: T,
    work: () => Promise<T>,
  ): Promise<T> {
    if (!due || this.lastRunUtcDate.get(sweepKey) === bucket) return fallback;
    const result = await work();
    this.lastRunUtcDate.set(sweepKey, bucket);
    return result;
  }

  async runTick(now: Date = new Date()): Promise<SchedulerTickReport> {
    const empty: SchedulerTickReport = {
      ranAt: now.toISOString(), skippedLocked: false, backupsEvaluated: 0,
      dunningRetried: 0, autoSuspended: 0, autoInvoicesCreated: 0, archiveRulesEvaluated: 0,
    };
    if (!this.dataSource?.isInitialized || this.running) return { ...empty, skippedLocked: true };
    this.running = true;

    let lockRunner: QueryRunner | null = null;
    let locked = false;
    try {
      lockRunner = this.dataSource.createQueryRunner();
      await lockRunner.connect();
      const lockRows = (await lockRunner.query(
        `SELECT pg_try_advisory_lock(hashtext($1)) AS acquired`,
        [ADVISORY_LOCK_KEY],
      )) as Array<{ acquired?: boolean }>;
      locked = Boolean(lockRows[0]?.acquired);
      if (!locked) return { ...empty, skippedLocked: true };

      const backupsEvaluated = await this.evaluateBackupSchedules(now);
      const minute = now.getUTCMinutes();
      const hour = now.getUTCHours();
      const utcDate = now.toISOString().slice(0, 10);
      const utcHour = now.toISOString().slice(0, 13);

      const autoInvoicesCreated = await this.runOncePerBucket(
        'auto_invoice', utcDate, hour > 0 || minute >= 5, 0, () => this.runAutoInvoiceSweep(now),
      );

      const dunning = await this.runOncePerBucket(
        'billing_dunning', utcHour, minute >= 10, { retried: 0, suspended: 0 }, () => this.runBillingDunningSweep(),
      );
      const dunningRetried = dunning.retried;
      const autoSuspended = dunning.suspended;

      const archiveRulesEvaluated = await this.runOncePerBucket(
        'archive_retention', utcDate, hour > 1 || (hour === 1 && minute >= 15), 0, () => this.runArchiveRetentionEvaluation(),
      );

      const memberAutoSuspended = await this.runOncePerBucket(
        'member_auto_suspend', utcDate, hour >= 2, 0, () => runMemberAutoSuspendSweep(this.dataSource),
      );

      const blacklistExpired = await this.runOncePerBucket(
        'blacklist_expiry', utcDate, hour > 2 || (hour === 2 && minute >= 15), 0, () => runBlacklistExpirySweep(this.dataSource),
      );

      return { ranAt: now.toISOString(), skippedLocked: false, backupsEvaluated, dunningRetried, autoSuspended, memberAutoSuspended, blacklistExpired, autoInvoicesCreated, archiveRulesEvaluated };
    } finally {
      if (locked && lockRunner) {
        await lockRunner.query(`SELECT pg_advisory_unlock(hashtext($1))`, [ADVISORY_LOCK_KEY]).catch(() => undefined);
      }
      if (lockRunner) {
        await lockRunner.release().catch(() => undefined);
      }
      this.running = false;
    }
  }

  private async evaluateBackupSchedules(now: Date): Promise<number> {
    const schedules = (await this.dataSource.query(
      `SELECT id, name, scope, library_id, cron_expression
         FROM public.superadmin_backup_operations_records
        WHERE deleted_at IS NULL AND kind = 'SCHEDULE' AND COALESCE(enabled, false) = true AND cron_expression IS NOT NULL`,
    )) as Array<{ id: string; name: string | null; scope: string; library_id: string | null; cron_expression: string }>;

    let evaluated = 0;
    for (const sched of schedules) {
      if (!matchesCronMinute(sched.cron_expression, now)) continue;
      evaluated += 1;
      const nextRunIso = computeNextCronRunIso(sched.cron_expression, now) ?? 'Scheduled';
      await this.dataSource.query(
        `UPDATE public.superadmin_backup_operations_records
            SET last_run_timestamp = $2, next_run_timestamp = $3, last_run_status = 'QUEUED', updated_at = NOW()
          WHERE id = $1 AND deleted_at IS NULL`,
        [sched.id, now.toISOString(), nextRunIso],
      );
      await this.dataSource.query(
        `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
         VALUES ($1::uuid, $2::uuid, 'BACKUP.SCHEDULE.TRIGGERED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
        [randomUUID(), randomUUID(), /^[0-9a-f-]{36}$/i.test(sched.id) ? sched.id : randomUUID(), JSON.stringify({ scheduleId: sched.id, name: sched.name, scope: sched.scope, libraryId: sched.library_id, triggeredAt: now.toISOString() })],
      );
      this.log('log', `SCHEDULER.BACKUP.TRIGGERED id=${sched.id} next=${nextRunIso}`);
    }
    return evaluated;
  }

  private async runAutoInvoiceSweep(now: Date): Promise<number> {
    const month = now.toISOString().slice(0, 7);
    const compact = month.replace('-', '');
    const policyRows = (await this.dataSource.query(
      `SELECT grace_days_before_suspension FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
    )) as Array<{ grace_days_before_suspension?: number }>;
    const graceDays = Math.max(1, Number(policyRows[0]?.grace_days_before_suspension ?? 7));
    const dueDate = new Date(now.getTime() + graceDays * 86_400_000).toISOString().slice(0, 10);
    const subs = (await this.dataSource.query(
      `SELECT s.id::text AS sub_id, s.library_id::text AS library_id, l.name AS lib_name, s.billing_cycle,
              s.recurring_amount_minor::text AS minor, p.name AS plan_name
         FROM public.superadmin_saas_subscriptions s
         JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
         LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
        WHERE s.deleted_at IS NULL AND UPPER(s.status) IN ('ACTIVE', 'PAST_DUE', 'GRACE_PERIOD')
          AND COALESCE(s.recurring_amount_minor, 0) > 0`,
    )) as Array<{ sub_id: string; library_id: string; lib_name: string; billing_cycle: string; minor: string; plan_name: string | null }>;

    let created = 0;
    for (const sub of subs) {
      const invNum = `INV-${compact}-${sub.sub_id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
      const subMinor = BigInt(sub.minor);
      const cgstMinor = (subMinor * 900n + 5000n) / 10000n;
      const total = Number(subMinor + cgstMinor + cgstMinor) / 100;
      const subtotal = Number(subMinor) / 100;
      const rows = (await this.dataSource.query(
        `INSERT INTO public.superadmin_billing_invoices_records (
           id, invoice_number, library_id, tenant, invoice_date, due_date, amount, subtotal, discount,
           cgst, sgst, igst, tax_type, status, method, gateway, gst, plan_name, billing_cycle,
           paid_amount, balance_due, retry_count, webhook_verified, items, revision, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,$9,$9,0,'intra','Pending','Direct Transfer','Direct Transfer','',$10,$11,0,$7,0,false,$12::jsonb,0,NOW())
         ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING RETURNING id`,
        [randomUUID(), invNum, sub.library_id, sub.lib_name, now.toISOString().slice(0, 10), dueDate, total, subtotal, Number(cgstMinor) / 100, sub.plan_name ?? 'Platform Subscription', sub.billing_cycle === 'YEARLY' ? 'Annual' : sub.billing_cycle === 'HALF_YEARLY' ? 'Half-Yearly' : 'Monthly', JSON.stringify([{ description: `${sub.plan_name ?? 'SaaS Plan'} (${month})`, quantity: 1, rate: subtotal, amount: subtotal, sacCode: '998314' }])],
      )) as Array<{ id?: string }>;
      if (rows.length > 0) created += 1;
    }
    return created;
  }

  private async runBillingDunningSweep(): Promise<{ retried: number; suspended: number }> {
    const policyRows = (await this.dataSource.query(
      `SELECT max_retries, retry_interval_hours, auto_suspend_on_final_failure FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
    )) as Array<{ max_retries?: number; retry_interval_hours?: number; auto_suspend_on_final_failure?: boolean }>;
    const policy = policyRows[0];
    if (!policy) return { retried: 0, suspended: 0 };
    const maxRetries = Math.max(1, Number(policy.max_retries ?? 3));
    const intervalHrs = Math.max(1, Number(policy.retry_interval_hours ?? 24));
    const retriedRows = (await this.dataSource.query(
      `UPDATE public.superadmin_billing_invoices_records
          SET retry_count = retry_count + 1, status = 'Overdue', updated_at = NOW()
        WHERE deleted_at IS NULL AND status IN ('Pending', 'Failed', 'Overdue')
          AND due_date IS NOT NULL AND due_date ~ '^\\d{4}-\\d{2}-\\d{2}$' AND due_date::date < CURRENT_DATE
          AND retry_count < $1 AND updated_at <= NOW() - $2::interval
        RETURNING id, library_id, retry_count`,
      [maxRetries, `${intervalHrs} hours`],
    )) as Array<{ id: string; library_id: string; retry_count: number }>;

    let suspended = 0;
    if (policy.auto_suspend_on_final_failure) {
      for (const inv of retriedRows) {
        if (inv.retry_count < maxRetries || !/^[0-9a-f-]{36}$/i.test(inv.library_id)) continue;
        const upd = (await this.dataSource.query(
          `UPDATE public.superadmin_saas_subscriptions SET status = 'SUSPENDED', updated_at = NOW()
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND status IN ('ACTIVE', 'PAST_DUE', 'GRACE_PERIOD') RETURNING id`,
          [inv.library_id],
        )) as Array<{ id: string }>;
        suspended += upd.length;
      }
    }
    return { retried: retriedRows.length, suspended };
  }

  private async runArchiveRetentionEvaluation(): Promise<number> {
    const rules = (await this.dataSource.query(
      `SELECT id, entity_type, retention_period_days FROM public.superadmin_retention_rules WHERE deleted_at IS NULL AND COALESCE(is_enabled, true) = true`,
    )) as Array<{ id: string; entity_type: string; retention_period_days: number }>;
    if (rules.length > 0) {
      await this.dataSource.query(
        `UPDATE public.superadmin_retention_rules SET last_run_at = NOW(), updated_at = NOW() WHERE deleted_at IS NULL AND COALESCE(is_enabled, true) = true`,
      );
      await this.dataSource.query(
        `INSERT INTO public.audit_logs (id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, new_value)
         VALUES ($1::uuid, 'SYSTEM_SCHEDULER', 'ARCHIVE.RETENTION.EVALUATED', NOW(), 'SUCCESS', 'RETENTION_POLICY', 'scheduler', $2::jsonb)`,
        [randomUUID(), JSON.stringify({ evaluatedRules: rules.length, mode: 'NON_DESTRUCTIVE_EVALUATION' })],
      );
    }
    return rules.length;
  }
}
