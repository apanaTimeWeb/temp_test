// RESPONSIBILITY: Atomic redacted audit_logs and registered outbox writer for manager security settings.
// FLOW: ManagerSettingsSecurityRepository -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { toSecurityUuidOrNull } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSecurityAuditInput } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

export async function recordSecurityAuditAndOutbox(
  manager: EntityManager,
  input: ManagerSecurityAuditInput,
): Promise<void> {
  const actorId = toSecurityUuidOrNull(input.actor.actorId);
  const requestId = toSecurityUuidOrNull(input.actor.requestId);
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       $5, $6::text, $7::uuid, $8::uuid, $9::jsonb, $10::jsonb, $11
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.operation,
      input.resourceType,
      input.resourceId,
      requestId,
      input.libraryId,
      JSON.stringify(input.oldValue),
      JSON.stringify(input.newValue),
      input.detail.slice(0, 255),
    ],
  );
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.eventPayload }),
    ],
  );
}
