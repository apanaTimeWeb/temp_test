// RESPONSIBILITY: Shared SQL projections and atomic redacted audit_logs writer for member ID cards.
// FLOW: repositories -> manager-members-id-card-generator-audit.helper.ts -> PostgreSQL (audit_logs)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerIdCardActorContext } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ID_CARD_SELECT_SQL = `
  c.id, c.branch_id, c.member_id, m.name AS member_name, m.member_code, m.phone,
  NULLIF(CONCAT_WS(' + ', sh.name, (SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.name) FROM public.admin_shifts sh2 WHERE sh2.library_id = c.library_id AND sh2.branch_id = c.branch_id AND sh2.deleted_at IS NULL AND sh2.id = ANY(COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])) AND sh2.id <> COALESCE(m.shift_id, '00000000-0000-0000-0000-000000000000'::uuid))), '') AS shift_name, s.seat_code,
  c.card_number, c.qr_payload, c.template_code, c.issued_date::text AS issued_date,
  c.expiry_date::text AS expiry_date, c.print_count, c.status::text AS status
`;

export const ID_CARD_JOINS_SQL = `
  FROM public.manager_member_id_cards c
  JOIN public.admin_members m
    ON m.id = c.member_id AND m.library_id = c.library_id AND m.branch_id = c.branch_id AND m.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh
    ON sh.id = m.shift_id AND sh.library_id = c.library_id AND sh.branch_id = c.branch_id AND sh.deleted_at IS NULL
  LEFT JOIN public.admin_seats s
    ON s.id = m.seat_id AND s.library_id = c.library_id AND s.branch_id = c.branch_id AND s.deleted_at IS NULL
`;

export const CANDIDATE_SELECT_SQL = `
  m.id, m.branch_id AS "branchId", m.member_code AS "smartId", m.name,
  NULLIF(BTRIM(m.phone), '') AS phone, m.status::text AS status,
  COALESCE(m.join_date::text, TO_CHAR(m.created_at, 'YYYY-MM-DD')) AS joined,
  m.expiry_date::text AS "expiryDate", m.department AS college,
  COALESCE(NULLIF(CONCAT_WS(' + ', sh.name, (SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.name) FROM public.admin_shifts sh2 WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL AND sh2.id = ANY(COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])) AND sh2.id <> COALESCE(m.shift_id, '00000000-0000-0000-0000-000000000000'::uuid))), ''), 'Unassigned') AS shift, COALESCE(s.seat_code, 'Unassigned') AS seat,
  lk.locker_code AS locker, COALESCE(b.name, 'Library Branch') AS branch,
  l.name AS "brandName",
  CASE WHEN m.status = 'ACTIVE'::public.admin_members_status_enum
        AND (m.expiry_date IS NULL OR m.expiry_date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date)
       THEN bs.wifi_ssid ELSE NULL END AS "wifiSsid",
  NULL::text AS "wifiPassword",
  CASE WHEN m.status = 'ACTIVE'::public.admin_members_status_enum
        AND (m.expiry_date IS NULL OR m.expiry_date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date)
        AND NULLIF(BTRIM(bs.wifi_ssid), '') IS NOT NULL
        AND NULLIF(BTRIM(bs.wifi_password), '') IS NOT NULL
       THEN true ELSE false END AS "wifiConfigured",
  COALESCE(NULLIF(BTRIM(bs.support_phone), ''), NULLIF(BTRIM(b.phone), ''), l.contact_phone) AS "helpdeskPhone",
  m.parent_phone AS "emergencyPhone",
  COALESCE(sub.plan_name, mp.name, m.category, 'Monthly') AS plan,
  COALESCE(sub.due_minor, 0)::bigint::text AS "dueMinor",
  COALESCE(sub.currency, 'INR') AS currency,
  idc.card_id AS "cardId", idc.card_number AS "cardNumber",
  idc.qr_payload AS "qrPayload", idc.card_status AS "cardStatus",
  COALESCE(idc.print_count, 0)::int AS "printCount",
  CASE WHEN m.photo_storage_key IS NOT NULL AND BTRIM(m.photo_storage_key) <> ''
       THEN '/api/v1/manager/members/new-admission/' || m.id::text || '/photo'
       ELSE NULL END AS "photoUrl"
`;

/** Single-member authorized projection (GET /:id only) to render WPA Wi-Fi QR without leaking credentials in bulk /candidates. */
export const CANDIDATE_SELECT_WITH_WIFI_SQL = CANDIDATE_SELECT_SQL.replace(
  'NULL::text AS "wifiPassword",',
  `CASE WHEN m.status = 'ACTIVE'::public.admin_members_status_enum
        AND (m.expiry_date IS NULL OR m.expiry_date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date)
       THEN bs.wifi_password ELSE NULL END AS "wifiPassword",`,
);

export const CANDIDATE_JOINS_SQL = `
  FROM public.admin_members m
  LEFT JOIN public.libraries l
    ON l.id = m.library_id AND l.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh
    ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
  LEFT JOIN public.admin_seats s
    ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
  LEFT JOIN public.admin_lockers lk
    ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.branch_id = m.branch_id AND lk.deleted_at IS NULL
  LEFT JOIN public.branches b
    ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
  LEFT JOIN public.admin_branch_settings bs
    ON bs.branch_id = m.branch_id AND bs.library_id = m.library_id AND bs.deleted_at IS NULL
  LEFT JOIN public.admin_membership_plans mp
    ON mp.id = m.plan_id AND mp.library_id = m.library_id AND mp.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT COALESCE(p.name, 'Monthly') AS plan_name, sub_i.due_amount_minor AS due_minor, sub_i.currency
      FROM public.manager_member_subscriptions sub_i
      LEFT JOIN public.admin_membership_plans p
        ON p.id = sub_i.plan_id AND p.library_id = sub_i.library_id AND p.deleted_at IS NULL
     WHERE sub_i.library_id = m.library_id AND sub_i.branch_id = m.branch_id
       AND sub_i.member_id = m.id AND sub_i.status = 'ACTIVE' AND sub_i.deleted_at IS NULL
     ORDER BY sub_i.created_at DESC, sub_i.id DESC LIMIT 1
  ) sub ON true
  LEFT JOIN LATERAL (
    SELECT ic.id AS card_id, ic.card_number, ic.qr_payload, ic.status::text AS card_status, ic.print_count
      FROM public.manager_member_id_cards ic
     WHERE ic.library_id = m.library_id AND ic.branch_id = m.branch_id
       AND ic.member_id = m.id AND ic.status = 'ACTIVE'::public.manager_member_id_cards_status_enum AND ic.deleted_at IS NULL
     ORDER BY ic.created_at DESC, ic.id DESC LIMIT 1
  ) idc ON true
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function recordIdCardAudit(
  manager: EntityManager,
  input: {
    readonly actor: ManagerIdCardActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly operation: 'ID_CARD_GENERATED' | 'ID_CARD_PRINTED';
    readonly detail: string;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvent?: Readonly<{ eventType: string; aggregateId: string; payload: Readonly<Record<string, unknown>> }>;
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
       'manager_member_id_cards', $5::text, $6::uuid, $7::uuid, '{}'::jsonb, $8::jsonb, $9
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null, input.operation,
      input.resourceId, requestId, input.libraryId,
      JSON.stringify(input.newValue), input.detail.slice(0, 255),
    ],
  );
  if (input.outboxEvent) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(), randomUUID(), input.outboxEvent.eventType, input.outboxEvent.aggregateId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.outboxEvent.payload }),
      ],
    );
  }
}
