// RESPONSIBILITY: Writes redacted audit_logs and Rule 50 outbox_events for manager branch info updates.
// FLOW: ManagerSettingsBranchInfoRepository -> writeBranchInfoAuditAndOutbox -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_BRANCH_INFO_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import { toBranchUuidOrNull } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerBranchInfoActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

export interface BranchInfoAuditOutboxInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly rowId: string;
  readonly previousRevision: number;
  readonly newRevision: number;
  readonly previousTimingLabel: string | null;
  readonly previousWifiSecurity: string | null;
  readonly changedFields: readonly string[];
  readonly wifiPasswordChanged: boolean;
  readonly actor: ManagerBranchInfoActorContext;
}

export async function writeBranchInfoAuditAndOutbox(
  manager: EntityManager,
  input: BranchInfoAuditOutboxInput,
): Promise<void> {
  const actorId = toBranchUuidOrNull(input.actor.actorId);
  const requestId = toBranchUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, 'BRANCH_INFO_UPDATED', NOW(), 'SUCCESS',
       'admin_branch_settings', $4::text, $5::uuid, $6::uuid, $7::jsonb, $8::jsonb, $9
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null, input.rowId, requestId, input.libraryId,
      JSON.stringify({ revision: input.previousRevision, timingLabel: input.previousTimingLabel, wifiSecurity: input.previousWifiSecurity }),
      JSON.stringify({ revision: input.newRevision, changedFields: input.changedFields, wifiPasswordChanged: input.wifiPasswordChanged }),
      `Updated branch settings (${input.changedFields.join(', ') || 'no-op'})`.slice(0, 255),
    ],
  );

  const outboxEventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(), outboxEventId, MANAGER_BRANCH_INFO_EVENTS.UPDATED, input.rowId,
      JSON.stringify({
        eventId: outboxEventId,
        libraryId: input.libraryId,
        branchId: input.branchId,
        actorId,
        requestId,
        changedFields: input.changedFields,
        wifiPasswordChanged: input.wifiPasswordChanged,
      }),
    ],
  );
}
