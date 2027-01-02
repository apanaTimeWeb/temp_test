// RESPONSIBILITY: Session & idempotency read repository for public auth sign-in (Rule 7, 39A, 103).
// FLOW: PublicAuthSignInService / SessionRefreshService -> PublicAuthSignInSessionReadRepository -> Master PostgreSQL

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  ActiveSessionLookupRecord,
  SignInIdempotencyRecord,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-types/public-auth-sign-in.types.js';

/**
 * Concern-split read repository for `public.user_sessions` and `public.idempotency_keys`
 * (split from `PublicAuthSignInReadRepository` per Rule 7 & Rule 75).
 */
@Injectable()
export class PublicAuthSignInSessionReadRepository {
  /** Loads and row-locks a persistent session joined with its user for refresh verification & rotation. */
  async findSessionForRefresh(
    manager: EntityManager,
    sessionId: string,
    userId: string,
  ): Promise<ActiveSessionLookupRecord | null> {
    const rows = (await manager.query(
      `SELECT s.id::text AS session_id,
              s.user_id::text AS user_id,
              s.status AS session_status,
              s.revoked_at,
              s.started_at,
              s.last_seen_at,
              s.created_at,
              s.expires_at,
              s.session_token_hash,
              s.revision,
              u.email,
              u.display_name,
              u.status AS user_status,
              COALESCE((to_jsonb(u)->>'is_temporary_password')::boolean, false) AS is_temporary_password
       FROM public.user_sessions s
       INNER JOIN public.users u ON u.id = s.user_id
       WHERE s.id = $1::uuid
         AND s.user_id = $2::uuid
         AND s.deleted_at IS NULL
         AND u.deleted_at IS NULL
       LIMIT 1
       FOR UPDATE OF s`,
      [sessionId, userId],
    )) as Array<{
      session_id: string;
      user_id: string;
      session_status: string;
      revoked_at: Date | string | null;
      started_at?: Date | string | null;
      last_seen_at?: Date | string | null;
      created_at?: Date | string | null;
      expires_at: Date | string | null;
      session_token_hash: string | null;
      revision: number;
      email: string;
      display_name: string;
      user_status: string;
      is_temporary_password?: boolean;
    }>;

    const row = rows[0];
    if (!row) return null;
    return {
      sessionId: row.session_id,
      userId: row.user_id,
      sessionStatus: row.session_status,
      revokedAt: row.revoked_at,
      startedAt: row.started_at ?? null,
      lastSeenAt: row.last_seen_at ?? null,
      createdAt: row.created_at ?? null,
      expiresAt: row.expires_at,
      sessionTokenHash: row.session_token_hash,
      revision: Number(row.revision ?? 0),
      email: row.email,
      displayName: row.display_name,
      userStatus: row.user_status,
      isTemporaryPassword: Boolean(row.is_temporary_password),
    };
  }

  /** [Scope: MASTER_DB] Looks up an unexpired idempotency record for an auth endpoint (Rule 103). */
  async findIdempotencyRecord(
    manager: EntityManager,
    idempotencyKey: string,
    endpointKey = 'POST:/auth/login',
  ): Promise<SignInIdempotencyRecord | null> {
    const rows = (await manager.query(
      `SELECT idempotency_key::text AS idempotency_key,
              btrim(request_fingerprint) AS request_fingerprint,
              status,
              response_status,
              response_payload
       FROM public.idempotency_keys
       WHERE tenant_scope_key = 'MASTER'
         AND endpoint_key = $2
         AND idempotency_key = $1::uuid
         AND (expires_at IS NULL OR expires_at > clock_timestamp())
       LIMIT 1`,
      [idempotencyKey, endpointKey],
    )) as Array<{
      idempotency_key: string;
      request_fingerprint: string;
      status: string;
      response_status: number | null;
      response_payload: unknown;
    }>;

    const row = rows[0];
    if (!row) return null;
    return {
      idempotencyKey: row.idempotency_key,
      requestFingerprint: row.request_fingerprint,
      status: row.status,
      responseStatus: row.response_status,
      responsePayload: row.response_payload,
    };
  }
}
