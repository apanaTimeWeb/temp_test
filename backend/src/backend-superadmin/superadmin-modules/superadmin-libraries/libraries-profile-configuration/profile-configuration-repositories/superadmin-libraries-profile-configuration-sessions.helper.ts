// RESPONSIBILITY: Transactional session-revocation SQL helpers scoped strictly to the authenticated actor (Rule 39 & Rule 75).
// FLOW: SuperadminLibrariesProfileConfigurationRepository -> superadmin-libraries-profile-configuration-sessions.helper.ts -> PostgreSQL

import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-events.constants.js';
import {
  PROFILE_UUID_REGEX,
  appendProfileAuditAndOutbox,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration-helpers.js';

interface SqlTx {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

/** Revokes every active session belonging to actorId except currentSessionId (when supplied). */
export async function revokeOtherActiveSessionsTx(
  tx: SqlTx,
  actorId: string,
  currentSessionId?: string,
): Promise<string[]> {
  const safeCurrentId = currentSessionId && PROFILE_UUID_REGEX.test(currentSessionId) ? currentSessionId : null;
  const rows = extractReturningRows<{ id: string }>(
    await tx.query(
      `UPDATE public.user_sessions
       SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1::uuid
         AND deleted_at IS NULL
         AND UPPER(COALESCE(status, '')) = 'ACTIVE'
         AND revoked_at IS NULL
         AND ($2::uuid IS NULL OR id <> $2::uuid)
       RETURNING id::text AS id`,
      [actorId, safeCurrentId],
    ),
  );
  return rows.map((row) => row.id).filter(Boolean);
}

/** Revokes one non-current session strictly owned by actorId with atomic audit + outbox records. */
export async function revokeOwnSingleSessionTx(
  tx: SqlTx,
  params: {
    actorId: string;
    sessionId: string;
    currentSessionId?: string;
    auditMeta: { requestId: string | null; actorRole: string; ipAddress: string | null };
  },
): Promise<string> {
  if (!PROFILE_UUID_REGEX.test(params.sessionId)) {
    throw new BadRequestException(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED);
  }
  if (params.currentSessionId && params.sessionId === params.currentSessionId) {
    throw new ConflictException(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.CURRENT_SESSION_LOCKED);
  }

  const rows = extractReturningRows<{ id: string; revision: number }>(
    await tx.query(
      `UPDATE public.user_sessions
       SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid
         AND user_id = $2::uuid
         AND deleted_at IS NULL
         AND UPPER(COALESCE(status, '')) = 'ACTIVE'
         AND revoked_at IS NULL
         AND (expires_at IS NULL OR expires_at > NOW())
       RETURNING id::text AS id, revision`,
      [params.sessionId, params.actorId],
    ),
  );
  if (rows.length === 0) {
    throw new NotFoundException(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.SESSION_NOT_FOUND);
  }

  const rev = Number(rows[0].revision ?? 1);
  await appendProfileAuditAndOutbox(tx, {
    actorId: params.actorId,
    eventType: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.SESSION_REVOKED,
    auditMeta: params.auditMeta,
    oldRevision: Math.max(0, rev - 1),
    newRevision: rev,
    resourceType: 'SESSION',
    resourceId: params.sessionId,
  });
  return rows[0].id;
}
