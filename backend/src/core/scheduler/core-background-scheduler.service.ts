// RESPONSIBILITY: Zero-dependency, PG advisory-locked background scheduler executing Backup Schedules, Billing Auto-Invoice/Dunning, and Archive Retention evaluations.
// FLOW: main.ts (SCHEDULER_ENABLED=true) -> CoreBackgroundSchedulerService -> PostgreSQL (single-instance advisory lock)

import { randomUUID } from 'node:crypto';
import type { DataSource, QueryRunner } from 'typeorm';

import { computeNextCronRunIso, matchesCronMinute } from '@/core/scheduler/core-cron-matcher.helper.js';
import { runBlacklistExpirySweep } from '@/core/scheduler/core-blacklist-expiry-sweep.helper.js';
import { runExpiredSeatAutoReleaseSweep } from '@/core/scheduler/core-expired-seat-release-sweep.helper.js';
import { runMemberAutoSuspendSweep } from '@/core/scheduler/core-member-auto-suspend-sweep.helper.js';
import { runOverduePromiseBrokenSweep } from '@/core/scheduler/core-overdue-promise-sweep.helper.js';
import {
  runScheduledArchiveEvaluation,
  runScheduledAutoInvoiceSweep,
} from '@/core/scheduler/core-scheduler-sweeps.helper.js';

export interface ScheduledBackupTarget {
  readonly id: string;
  readonly name: string | null;
  readonly scope: string;
  readonly libraryId: string | null;
  readonly cronExpression: string;
}

export interface ScheduledBackupOutcome {
  readonly status: 'COMPLETED' | 'FAILED';
  readonly executionId: string;
  readonly sizeBytes?: number;
  readonly sha256Checksum?: string;
  readonly storageLocation?: string;
  readonly totalRecords?: number;
  readonly durationSeconds?: number;
  readonly error?: string;
}

export interface SchedulerTickReport {
  readonly ranAt: string;
  readonly skippedLocked: boolean;
  readonly backupsEvaluated: number;
  readonly dunningRetried: number;
  readonly autoSuspended: number;
  readonly memberAutoSuspended?: number;
  readonly blacklistExpired?: number;
  readonly expiredSeatsReleased?: number;
  readonly overduePromisesBroken?: number;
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
      readonly onBackupScheduleDue?: (target: ScheduledBackupTarget) => Promise<ScheduledBackupOutcome>;
      readonly onTenantSuspended?: (libraryId: string) => Promise<void>;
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
    try {
      const result = await work();
      this.lastRunUtcDate.set(sweepKey, bucket);
      return result;
    } catch (err) {
      this.log('warn', `SCHEDULER.SWEEP.FAILED key=${sweepKey} bucket=${bucket} err=${err instanceof Error ? err.message : 'unknown'}`);
      return fallback;
    }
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
        'auto_invoice', utcDate, hour > 0 || minute >= 5, 0, () => runScheduledAutoInvoiceSweep(this.dataSource, now),
      );
      const dunning = await this.runOncePerBucket(
        'billing_dunning', utcHour, minute >= 10, { retried: 0, suspended: 0 }, () => this.runBillingDunningSweep(),
      );
      const archiveRulesEvaluated = await this.runOncePerBucket(
        'archive_retention', utcDate, hour > 1 || (hour === 1 && minute >= 15), 0, () => runScheduledArchiveEvaluation(this.dataSource, now),
      );
      const memberAutoSuspended = await this.runOncePerBucket(
        'member_auto_suspend', utcDate, hour >= 2, 0, () => runMemberAutoSuspendSweep(this.dataSource),
      );
      const blacklistExpired = await this.runOncePerBucket(
        'blacklist_expiry', utcDate, hour > 2 || (hour === 2 && minute >= 15), 0, () => runBlacklistExpirySweep(this.dataSource),
      );
      const expiredSeatsReleased = await this.runOncePerBucket(
        'expired_seat_release', utcDate, hour > 2 || (hour === 2 && minute >= 30), 0, () => runExpiredSeatAutoReleaseSweep(this.dataSource),
      );
      const overduePromisesBroken = await this.runOncePerBucket(
        'overdue_promise_broken', utcDate, hour > 2 || (hour === 2 && minute >= 45), 0, () => runOverduePromiseBrokenSweep(this.dataSource),
      );

      return {
        ranAt: now.toISOString(), skippedLocked: false, backupsEvaluated,
        dunningRetried: dunning.retried, autoSuspended: dunning.suspended,
        memberAutoSuspended, blacklistExpired, expiredSeatsReleased, overduePromisesBroken,
        autoInvoicesCreated, archiveRulesEvaluated,
      };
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
      const nowIso = now.toISOString();

      if (!this.options.onBackupScheduleDue) {
        await this.dataSource.query(
          `UPDATE public.superadmin_backup_operations_records
              SET last_run_timestamp = $2, next_run_timestamp = $3, last_run_status = 'QUEUED', updated_at = NOW()
            WHERE id = $1 AND deleted_at IS NULL`,
          [sched.id, nowIso, nextRunIso],
        );
        await this.dataSource.query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
           VALUES ($1::uuid, $2::uuid, 'BACKUP.SCHEDULE.TRIGGERED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
          [randomUUID(), randomUUID(), /^[0-9a-f-]{36}$/i.test(sched.id) ? sched.id : randomUUID(), JSON.stringify({ scheduleId: sched.id, name: sched.name, scope: sched.scope, libraryId: sched.library_id, triggeredAt: nowIso })],
        );
        this.log('log', `SCHEDULER.BACKUP.TRIGGERED id=${sched.id} next=${nextRunIso}`);
        continue;
      }

      const outcome = await this.options.onBackupScheduleDue({
        id: sched.id, name: sched.name, scope: sched.scope,
        libraryId: sched.library_id, cronExpression: sched.cron_expression,
      });
      const isOk = outcome.status === 'COMPLETED';
      const snapshotNumber = `SNP-${outcome.executionId.slice(0, 8).toUpperCase()}`;
      await this.dataSource.query(
        `INSERT INTO public.superadmin_backup_operations_records (
           id, kind, scope, storage_target, encryption_standard, encryption_mode, library_id,
           snapshot_label, snapshot_number, dual_cloud_sync, include_audit_logs, reason,
           verification_status, size_bytes, sha256_checksum, storage_location, total_records,
           duration_seconds, last_run_timestamp, last_run_status, status, created_at, updated_at
         ) VALUES (
           $1, 'EXECUTION', $2, 'LOCAL_DISK', 'NONE', 'NONE', $3,
           $4, $5, false, true, $6,
           $7, $8, $9, $10, $11,
           $12, $13, $7, $14, $13::timestamptz, NOW()
         )`,
        [
          outcome.executionId, sched.scope, sched.library_id,
          sched.name ? `Scheduled: ${sched.name}` : 'Scheduled Backup', snapshotNumber,
          isOk ? `Scheduled run (${sched.cron_expression})` : (outcome.error ?? 'Scheduled backup failed').slice(0, 250),
          isOk ? 'VERIFIED' : 'FAILED', outcome.sizeBytes ?? null, outcome.sha256Checksum ?? null,
          outcome.storageLocation ?? null, outcome.totalRecords ?? null, outcome.durationSeconds ?? null,
          nowIso, outcome.status,
        ],
      );
      await this.dataSource.query(
        `UPDATE public.superadmin_backup_operations_records
            SET last_run_timestamp = $2, next_run_timestamp = $3, last_run_status = $4, updated_at = NOW()
          WHERE id = $1 AND deleted_at IS NULL`,
        [sched.id, nowIso, nextRunIso, isOk ? 'VERIFIED' : 'FAILED'],
      );
      const eventType = isOk ? 'BACKUP.OPERATION.COMPLETED' : 'BACKUP.OPERATION.FAILED';
      await this.dataSource.query(
        `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
         VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
        [randomUUID(), randomUUID(), eventType, outcome.executionId, JSON.stringify({ scheduleId: sched.id, executionId: outcome.executionId, status: outcome.status, sizeBytes: outcome.sizeBytes ?? null })],
      );
      this.log(isOk ? 'log' : 'warn', `SCHEDULER.BACKUP.${outcome.status} sched=${sched.id} exec=${outcome.executionId}`);
    }
    return evaluated;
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
        const suspendedSubId = await this.dataSource.transaction(async (tx) => {
          const upd = (await tx.query(
            `UPDATE public.superadmin_saas_subscriptions SET status = 'SUSPENDED', updated_at = NOW()
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND status IN ('ACTIVE', 'PAST_DUE', 'GRACE_PERIOD') RETURNING id`,
            [inv.library_id],
          )) as Array<{ id: string }>;
          if (upd.length === 0) return null;
          await tx.query(
            `UPDATE public.libraries SET status = 'SUSPENDED', updated_at = NOW()
              WHERE id = $1::uuid AND deleted_at IS NULL AND UPPER(status) <> 'SUSPENDED'`,
            [inv.library_id],
          );
          const payload = { libraryId: inv.library_id, invoiceId: inv.id, retryCount: inv.retry_count, reason: 'FINAL_DUNNING_FAILURE' };
          await tx.query(
            `INSERT INTO public.audit_logs (id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, library_id, new_value)
             VALUES ($1::uuid, 'SYSTEM_SCHEDULER', 'SUBSCRIPTIONS.SUBSCRIPTION.AUTO_SUSPENDED', NOW(), 'SUCCESS', 'SUBSCRIPTION', $2, $3::uuid, $4::jsonb)`,
            [randomUUID(), upd[0]!.id, inv.library_id, JSON.stringify(payload)],
          );
          await tx.query(
            `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
             VALUES ($1::uuid, $2::uuid, 'SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
            [randomUUID(), randomUUID(), upd[0]!.id, JSON.stringify(payload)],
          );
          return upd.length;
        });
        if (suspendedSubId) {
          suspended += suspendedSubId;
          await this.options.onTenantSuspended?.(inv.library_id).catch(() => undefined);
        }
      }
    }
    return { retried: retriedRows.length, suspended };
  }
}
