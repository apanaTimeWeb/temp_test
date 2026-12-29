// RESPONSIBILITY: Single-owner bootstrap repository inserting the initial subscription (with optional atomic promo lock & redemption) during library onboarding.
// FLOW: main.ts host composition -> SuperadminSubscriptionsOverviewBootstrapRepository.attachInitialSubscription -> PostgreSQL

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
  readonly couponCode?: string;
  readonly idempotencyKey?: string;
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

interface PromoLockRow {
  readonly id: string;
  readonly code: string;
  readonly active: boolean;
  readonly discount_kind: string;
  readonly discount_amount_minor: string | null;
  readonly discount_percent: string | null;
  readonly max_uses: number | null;
  readonly applicable_plan_ids: string[] | null;
  readonly is_expired: boolean;
  readonly redemption_count: number;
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

function computeDiscountedMinor(promo: PromoLockRow, baseMinorStr: string): { finalMinor: string; discountPct: number | null } {
  const baseMinor = BigInt(baseMinorStr);
  if (baseMinor <= 0n) return { finalMinor: '0', discountPct: null };
  if (promo.discount_kind === 'PERCENT') {
    const pctNum = Number(promo.discount_percent ?? 0);
    const scaled = BigInt(Math.round(Math.min(100, Math.max(0, pctNum)) * 10000));
    const discountMinor = (baseMinor * scaled) / 1_000_000n;
    return { finalMinor: (baseMinor - discountMinor).toString(), discountPct: Number(pctNum.toFixed(4)) };
  }
  const rawFixed = BigInt(promo.discount_amount_minor ?? '0');
  const discountMinor = rawFixed > baseMinor ? baseMinor : rawFixed > 0n ? rawFixed : 0n;
  const pct = Math.round((Number(discountMinor) / Number(baseMinor)) * 1000000) / 10000;
  return { finalMinor: (baseMinor - discountMinor).toString(), discountPct: pct > 0 ? pct : null };
}

export class SuperadminSubscriptionsOverviewBootstrapRepository {
  constructor(private readonly masterDatabase: string) {
    invariant(databaseName(masterDatabase), 'SUBSCRIPTION.BOOTSTRAP.DATABASE_INVALID');
  }

  async attachInitialSubscription(
    tx: BootstrapSubscriptionTx,
    input: AttachInitialSubscriptionInput,
  ): Promise<Readonly<{ subscriptionId: string; status: 'TRIAL' | 'ACTIVE'; planName: string }>> {
    invariant(tx.queryRunner?.isTransactionActive === true, 'SUBSCRIPTION.BOOTSTRAP.TRANSACTION_REQUIRED');
    if (!uuid(input.libraryId) || !uuid(input.planId)) throw new BadRequestException('VALIDATION.DTO.FAILED');

    const planRows = (await tx.query(
      `SELECT id::text AS id, name, currency, monthly_minor::text AS monthly_minor,
              half_yearly_minor::text AS half_yearly_minor, yearly_minor::text AS yearly_minor,
              trial_days, free_trial, active
       FROM public.superadmin_saas_plans
       WHERE id = $1::uuid AND deleted_at IS NULL AND active = TRUE LIMIT 1`,
      [input.planId],
    )) as PlanRow[];
    const plan = planRows[0];
    if (!plan) throw new NotFoundException('LIBRARY.PLAN.NOT_FOUND');

    const status: 'TRIAL' | 'ACTIVE' = input.isTrial ? 'TRIAL' : 'ACTIVE';
    const startsAt = new Date();
    const startsAtIso = startsAt.toISOString();
    const expiresAtIso = computeExpiryIso(startsAt, input.billingCycle, input.isTrial, plan.trial_days);
    const renewalDate = expiresAtIso.slice(0, 10);
    let recurringAmountMinor = input.isTrial ? null : resolveCycleAmountMinor(plan, input.billingCycle);
    const currency = input.isTrial ? null : String(plan.currency ?? 'INR').trim().toUpperCase();
    let discountPercent: number | null = null;
    let lockedPromoId: string | null = null;

    if (!input.isTrial && input.couponCode?.trim() && recurringAmountMinor !== null) {
      const cleanCode = input.couponCode.trim().toUpperCase();
      const promoRows = (await tx.query(
        `SELECT p.id::text AS id, p.code, p.active, p.discount_kind,
                p.discount_amount_minor::text AS discount_amount_minor, p.discount_percent::text AS discount_percent,
                p.max_uses, p.applicable_plan_ids, (p.expires_at IS NOT NULL AND p.expires_at <= NOW()) AS is_expired,
                (SELECT COUNT(*)::int FROM public.superadmin_plans_promotion_redemptions r WHERE r.promotion_id = p.id) AS redemption_count
         FROM public.superadmin_saas_promotions p
         WHERE UPPER(BTRIM(p.code)) = UPPER(BTRIM($1)) AND p.deleted_at IS NULL FOR UPDATE`,
        [cleanCode],
      )) as PromoLockRow[];
      const promo = promoRows[0];
      if (!promo) throw new BadRequestException('LIBRARY.PROMO.NOT_FOUND');
      if (!promo.active) throw new BadRequestException('LIBRARY.PROMO.INACTIVE');
      if (promo.is_expired) throw new BadRequestException('LIBRARY.PROMO.EXPIRED');
      if (promo.max_uses !== null && Number(promo.redemption_count) >= Number(promo.max_uses)) {
        throw new BadRequestException('LIBRARY.PROMO.EXHAUSTED');
      }
      const targeted = Array.isArray(promo.applicable_plan_ids) ? promo.applicable_plan_ids.map((id) => id.toLowerCase()) : [];
      if (targeted.length > 0 && !targeted.includes(plan.id.toLowerCase())) {
        throw new BadRequestException('LIBRARY.PROMO.PLAN_INELIGIBLE');
      }
      const applied = computeDiscountedMinor(promo, recurringAmountMinor);
      recurringAmountMinor = applied.finalMinor;
      discountPercent = applied.discountPct;
      lockedPromoId = promo.id;
    }

    const subscriptionId = randomUUID();
    await tx.query(
      `INSERT INTO public.superadmin_saas_subscriptions (
         id, library_id, plan_id, billing_cycle, status, starts_at, expires_at, renewal_date,
         recurring_amount_minor, currency, grace_period_days, auto_renewal, discount_percent, revision
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::timestamptz, $7::timestamptz, $8::date, $9::bigint, $10, 7, $11, $12::numeric, 0)`,
      [subscriptionId, input.libraryId, plan.id, input.billingCycle, status, startsAtIso, expiresAtIso, renewalDate, recurringAmountMinor, currency, !input.isTrial, discountPercent],
    );

    if (lockedPromoId) {
      const redemptionKey = input.idempotencyKey && uuid(input.idempotencyKey) ? input.idempotencyKey : randomUUID();
      await tx.query(
        `INSERT INTO public.superadmin_plans_promotion_redemptions (id, promotion_id, library_id, subscription_id, redeemed_at, idempotency_key)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, CURRENT_TIMESTAMP, $5::uuid)`,
        [randomUUID(), lockedPromoId, input.libraryId, subscriptionId, redemptionKey],
      );
    }

    const eventId = randomUUID();
    const requestId = input.idempotencyKey && uuid(input.idempotencyKey) ? input.idempotencyKey : randomUUID();
    const eventPayload = JSON.stringify({
      aggregateId: subscriptionId,
      revision: 0,
      requestId,
      libraryId: input.libraryId,
    });
    await tx.query(
      `WITH logged AS (
         INSERT INTO public.events_log (id, event_id, event_type, aggregate_type, aggregate_id, occurred_at, library_id, schema_version, payload)
         VALUES ($1::uuid, $2::uuid, 'SUBSCRIPTIONS.SUBSCRIPTION.CREATED', 'SUBSCRIPTION', $3::uuid, CURRENT_TIMESTAMP, $4::uuid, 1, $5::jsonb)
         RETURNING event_id
       )
       INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       SELECT $6::uuid, event_id, 'SUBSCRIPTIONS.SUBSCRIPTION.CREATED', $3::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, NULL, 0, 'PENDING'
       FROM logged`,
      [randomUUID(), eventId, subscriptionId, input.libraryId, eventPayload, randomUUID()],
    );

    return Object.freeze({ subscriptionId, status, planName: plan.name });
  }
}
