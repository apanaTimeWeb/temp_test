// RESPONSIBILITY: Write-only repository for public auth sign-in session and attempt persistence (Rule 7, 99).
// FLOW: PublicAuthSignInService -> PublicAuthSignInWriteRepository -> Master PostgreSQL DataSource
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';

export interface CreateSignInSessionInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAtIso: string;
  readonly sessionTokenHash: string;
}

export interface RecordSignInAttemptInput {
  readonly userId: string | null;
  readonly status: 'SUCCESS' | 'FAILED';
  readonly failureReason: string | null;
}

/**
 * Parameterized write repository persisting login attempts and user sessions.
 */
@Injectable()
export class PublicAuthSignInWriteRepository {
  /**
   * Inserts an immutable login attempt record into `public.user_login_attempts`.
   */
  async recordAttempt(manager: EntityManager, input: RecordSignInAttemptInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_login_attempts (id, user_id, occurred_at, device, browser, status, failure_reason)
       VALUES ($1::uuid, $2::uuid, clock_timestamp(), $3, $4, $5, $6)`,
      [randomUUID(), input.userId, 'web-public-auth', 'http-api', input.status, input.failureReason],
    );
  }

  /**
   * Inserts a new active session record into `public.user_sessions` (storing only the SHA-256 token hash).
   */
  async createSession(manager: EntityManager, input: CreateSignInSessionInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_sessions
        (id, user_id, device, last_seen_at, status, started_at, expires_at, session_token_hash, revision)
       VALUES ($1::uuid, $2::uuid, $3, clock_timestamp(), $4, clock_timestamp(), $5::timestamptz, $6, 0)`,
      [
        input.sessionId,
        input.userId,
        'web-public-auth',
        'ACTIVE',
        input.expiresAtIso,
        input.sessionTokenHash,
      ],
    );
  }
}
