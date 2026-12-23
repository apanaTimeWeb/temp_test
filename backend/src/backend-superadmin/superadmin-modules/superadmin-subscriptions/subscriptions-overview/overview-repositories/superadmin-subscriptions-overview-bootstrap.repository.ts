// RESPONSIBILITY: Single-owner bootstrap repository inserting the initial subscription row inside a caller's transaction during library onboarding (Rule 39A).
// FLOW: main.ts host composition -> SuperadminSubscriptionsOverviewBootstrapRepository.attachInitialSubscription -> PostgreSQL (superadmin_saas_plans, superadmin_saas_subscriptions, outbox_events)

import { randomUUID } from 'node:crypto';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';

export type BootstrapBillingCycle = 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY';

export interface BootstrapSubscriptionTx {
  readonly queryRunner?: { readonly isTransactionActive: boolean } | null;
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export interface AttachInitialSubscriptionInput {
  readonly libraryId: string;
  readonly planId: string;
  readonly actorId: string;
  readonly billingCycle: BootstrapBillingCycle;
  readonly isTrial: boolean;
}

interface PlanRow {
  readonly id: string;
  readonly name: string;
  readonly currency: string;
  readonly monthly_minor: string;
  readonly half_yearly_minor: string | null;
  readonly yearly_minor: string | null;
  readonly trial_days: number | null;
  readonly free_trial: boolean | null;
  readonly active: boolean;
}

function resolveCycleAmountMinor(plan: PlanRow, cycle: BootstrapBillingCycle): string {
  if (cycle === 'YEARLY') return plan.yearly_minor ?? String(BigInt(plan.monthly_minor) * 12n);
  if (cycle === 'HALF_YEARLY') return plan.half_yearly_minor ?? String(BigInt(plan.monthly_minor) * 6n);
  return plan.monthly_minor;
}

function computeExpiryIso(startsAt: Date, cycle: BootstrapBillingCycle, isTrial: boolean, trialDays: number | null): string {
  const days = isTrial ? Math.max(1, Number(trialDays ?? 14)) : cycle === 'YEARLY' ? 365 : cycle === 'HALF_YEARLY' ? 182 : 30;
  return new Date(startsAt.getTime() + days * 86_400_000).toISOString();
}

export class SuperadminSubscriptionsOverviewBootstrapRepository {
  constructor(private readonly masterDatabase: string) {
    invariant(databaseName(masterDatabase), 'SUBSCRIPTION.BOOTSTRAP.DATABASE_INVALID');
  }

  /**
   * Attaches the initial SaaS subscription atomically inside the caller's active transaction.
   */
  async attachInitialSubscription(tx: BootstrapSubscriptionTx, input: AttachInitialSubscriptionInput): Promise<Readonly<{ subscriptionId: string; status: 'TRIAL' | 'ACTIVE'; planName: string }>> {
    invariant(tx.queryRunner?.isTransactionActive === true, 'SUBSCRIPTION.BOOTSTRAP.TRANSACTION_REQUIRED');
    if (!uuid(input.libraryId) || !uuid(input.planId)) {
      throw new BadRequestException('VALIDATION.DTO.FAILED');
    }

    const planRows = (await tx.query(
      `SELECT id::text AS id, name, currency, monthly_minor::text AS monthly_minor,
              half_yearly_minor::text AS half_yearly_minor, yearly_minor::text AS yearly_minor,
              trial_days, free_trial, active
       FROM public.superadmin_saas_plans
       WHERE id = $1::uuid AND deleted_at IS NULL AND active = TRUE
       LIMIT 1`,
      [input.planId],
    )) as PlanRow[];

    const plan = planRows[0];
    if (!plan) {
      throw new NotFoundException('LIBRARY.PLAN.NOT_FOUND');
    }

    const status: 'TRIAL' | 'ACTIVE' = input.isTrial ? 'TRIAL' : 'ACTIVE';
    const startsAt = new Date();
    const startsAtIso = startsAt.toISOString();
    const expiresAtIso = computeExpiryIso(startsAt, input.billingCycle, input.isTrial, plan.trial_days);
    const renewalDate = expiresAtIso.slice(0, 10);
    const recurringAmountMinor = input.isTrial ? null : resolveCycleAmountMinor(plan, input.billingCycle);
    const currency = input.isTrial ? null : String(plan.currency ?? 'INR').trim().toUpperCase();
    const subscriptionId = randomUUID();

    await tx.query(
      `INSERT INTO public.superadmin_saas_subscriptions (
         id, library_id, plan_id, billing_cycle, status, starts_at, expires_at, renewal_date,
         recurring_amount_minor, currency, grace_period_days, auto_renewal, revision
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::timestamptz, $7::timestamptz, $8::date, $9::bigint, $10, 7, $11, 0)`,
      [
        subscriptionId,
        input.libraryId,
        plan.id,
        input.billingCycle,
        status,
        startsAtIso,
        expiresAtIso,
        renewalDate,
        recurringAmountMinor,
        currency,
        !input.isTrial,
      ],
    );

    await tx.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, 'SUBSCRIPTIONS.SUBSCRIPTION.CREATED', $3::uuid, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        subscriptionId,
        JSON.stringify({ subscriptionId, libraryId: input.libraryId, planId: plan.id, status, actorId: input.actorId, revision: 0 }),
      ],
    );

    return Object.freeze({ subscriptionId, status, planName: plan.name });
  }
}
