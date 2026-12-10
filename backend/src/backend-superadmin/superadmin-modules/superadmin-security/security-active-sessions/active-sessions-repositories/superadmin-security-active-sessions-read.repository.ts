// RESPONSIBILITY: Persists and queries superadmin active sessions in PostgreSQL.
// FLOW: SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository -> PostgreSQL (superadmin_security_active_sessions_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { ActiveSessionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

@Injectable()
export class SuperadminSecurityActiveSessionsReadRepository {
  private readonly sessions = new Map<string, ActiveSessionRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_active_sessions_records (
        session_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_security_active_sessions_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly ActiveSessionRecord[]): void {
    this.sessions.clear();
    for (const s of items) this.sessions.set(s.sessionId, s);
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<ActiveSessionRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: ActiveSessionRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.sessions.size > 0) {
        for (const s of this.sessions.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_security_active_sessions_records (session_id, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (session_id) DO NOTHING`,
            [s.sessionId, JSON.stringify(s)],
          );
        }
      }
    }
    return Array.from(this.sessions.values());
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(sessionId: string): Promise<ActiveSessionRecord | undefined> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL AND session_id = $1 LIMIT 1`,
        [sessionId],
      )) as Array<{ payload: ActiveSessionRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.sessions.get(sessionId);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: ActiveSessionRecord): Promise<ActiveSessionRecord> {
    this.sessions.set(record.sessionId, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_security_active_sessions_records (session_id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (session_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.sessionId, JSON.stringify(record)],
      );
    }
    return record;
  }
}
