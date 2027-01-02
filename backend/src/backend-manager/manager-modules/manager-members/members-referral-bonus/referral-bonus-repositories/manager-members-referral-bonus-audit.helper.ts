// RESPONSIBILITY: Shared SQL projections, atomic audit_logs, and registered outbox helper for referrals.
// FLOW: repositories -> manager-members-referral-bonus-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerReferralActorContext } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const REFERRAL_SELECT_SQL = `
  r.id, r.branch_id, r.referrer_member_id, m.name AS referrer_name,
  r.referred_member_names, r.bonus_earned_minor::text,
  r.redeemed_minor::text, r.balance_minor::text, r.currency, r.created_at::text, r.planned_method,
  to_char(r.created_at AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS created_date,
  (SELECT v.id::text FROM public.admin_referral_payout_vouchers v
    WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
    ORDER BY v.created_at DESC, v.id DESC LIMIT 1) AS latest_voucher_id,
  (SELECT v.mode::text FROM public.admin_referral_payout_vouchers v
    WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
    ORDER BY v.created_at DESC, v.id DESC LIMIT 1) AS latest_mode,
  (SELECT v.notes FROM public.admin_referral_payout_vouchers v
    WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
    ORDER BY v.created_at DESC, v.id DESC LIMIT 1) AS latest_notes
`;

export const REFERRAL_JOIN_SQL = `
  FROM public.admin_referrals r
  LEFT JOIN public.libraries l
    ON l.id = r.library_id AND l.deleted_at IS NULL
  LEFT JOIN public.admin_members m
    ON m.id = r.referrer_member_id AND m.library_id = r.library_id AND m.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function resolveReferralActorDisplayName(
  manager: EntityManager,
  libraryId: string,
  actorId: string | undefined,
): Promise<string> {
  const trimmed = actorId?.trim();
  if (!trimmed) return 'SYSTEM';
  if (!UUID_RE.test(trimmed)) return trimmed.slice(0, 120);
  const rows = (await manager.query(
    `SELECT COALESCE(
       (SELECT NULLIF(BTRIM(s.name), '')
          FROM public.admin_staff s
         WHERE s.library_id = $2::uuid AND s.master_user_id = $1::uuid AND s.deleted_at IS NULL
         LIMIT 1),
       (SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.email), ''))
          FROM public.users u
         WHERE u.id = $1::uuid AND u.deleted_at IS NULL
         LIMIT 1),
       'SYSTEM'
     ) AS display_name`,
    [trimmed, libraryId],
  )) as Array<{ display_name?: string | null }>;
  const resolved = rows[0]?.display_name?.trim();
  return resolved && !UUID_RE.test(resolved) ? resolved.slice(0, 120) : 'SYSTEM';
}

export async function recordReferralAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerReferralActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly operation: 'REFERRAL_BONUS_CREATED' | 'REFERRAL_BONUS_APPROVED' | 'REFERRAL_VOUCHER_REVERSED' | 'REFERRAL_BONUS_DELETED';
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvents: ReadonlyArray<Readonly<{ eventType: string; aggregateId: string; payload: Readonly<Record<string, unknown>> }>>;
  },
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_referrals', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null, input.operation,
      input.resourceId, requestId, input.libraryId,
      JSON.stringify(input.oldValue), JSON.stringify(input.newValue), input.detail.slice(0, 255),
    ],
  );

  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(), randomUUID(), evt.eventType, evt.aggregateId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload }),
      ],
    );
  }
}
