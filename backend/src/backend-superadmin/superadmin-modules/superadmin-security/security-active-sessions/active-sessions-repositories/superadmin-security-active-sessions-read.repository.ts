// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin active sessions (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository -> PostgreSQL (superadmin_security_active_sessions_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityActiveSessionsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import type { ActiveSessionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

@Injectable()
export class SuperadminSecurityActiveSessionsReadRepository {
  private readonly sessions = new Map<string, ActiveSessionRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityActiveSessionsInternalException(
      'SECURITY.ACTIVE_SESSIONS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for active sessions.',
    );
  }

  /**
   * @description Seeds active session records strictly for offline unit test harnesses.
   */
  seed(items: readonly ActiveSessionRecord[]): void {
    this.sessions.clear();
    for (const s of items) this.sessions.set(s.sessionId, s);
    this.seeded = true;
  }

  /**
   * @description Queries all non-deleted active session records from PostgreSQL.
   */
  async findAllAsync(): Promise<ActiveSessionRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
        )) as Array<{ payload: ActiveSessionRecord }>;
        return rows.map((r) => r.payload);
      } catch (err) {
        if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
        throw new SuperadminSecurityActiveSessionsInternalException(
          'SECURITY.ACTIVE_SESSIONS.QUERY_FAILED',
          'Failed to query active sessions from PostgreSQL.',
        );
      }
    }
    return Array.from(this.sessions.values());
  }

  /**
   * @description Queries a single non-deleted active session record by sessionId.
   */
  async findByIdAsync(sessionId: string): Promise<ActiveSessionRecord | undefined> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL AND session_id = $1 LIMIT 1`,
          [sessionId],
        )) as Array<{ payload: ActiveSessionRecord }>;
        return rows[0]?.payload;
      } catch (err) {
        if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
        throw new SuperadminSecurityActiveSessionsInternalException(
          'SECURITY.ACTIVE_SESSIONS.QUERY_FAILED',
          'Failed to lookup active session in PostgreSQL.',
        );
      }
    }
    return this.sessions.get(sessionId);
  }

  /**
   * @description Upserts an active session record into PostgreSQL.
   */
  async saveAsync(record: ActiveSessionRecord): Promise<ActiveSessionRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_security_active_sessions_records (session_id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (session_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.sessionId, JSON.stringify(record)],
        );
        return record;
      } catch (err) {
        if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
        throw new SuperadminSecurityActiveSessionsInternalException(
          'SECURITY.ACTIVE_SESSIONS.PERSIST_FAILED',
          'Failed to persist active session record in PostgreSQL.',
        );
      }
    }
    this.sessions.set(record.sessionId, record);
    return record;
  }
}
