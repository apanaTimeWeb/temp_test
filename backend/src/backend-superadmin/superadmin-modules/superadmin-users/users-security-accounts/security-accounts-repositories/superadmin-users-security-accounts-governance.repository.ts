// RESPONSIBILITY: Persistence layer for users-security-accounts (governance): parameterized data access on superadmin_security_account_locks, superadmin_security_account_elevations; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminUsersSecurityAccountsGovernanceService -> SuperadminUsersSecurityAccountsGovernanceRepository -> PostgreSQL (superadmin_security_account_locks, superadmin_security_account_elevations)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface LockedAccountEntry {
  readonly userId: string;
  readonly reason: string;
  readonly lockedAt: string;
}

export interface TempElevationEntry {
  readonly userId: string;
  readonly elevatedRole: string;
  readonly expiresAt: string;
  readonly justification: string;
}

/**
 * superadmin-users-security-accounts-governance.repository implementation.
 */
@Injectable()
export class SuperadminUsersSecurityAccountsGovernanceRepository {
  private readonly lockedAccounts = new Map<string, LockedAccountEntry>();
  private readonly elevations = new Map<string, TempElevationEntry>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_account_locks (
        user_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_account_elevations (
        user_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes saveLock operation.
   * @returns Operation result.
   */
  saveLock(entry: LockedAccountEntry): LockedAccountEntry {
    this.lockedAccounts.set(entry.userId, entry);
    return entry;
  }

  /**
   * @description Executes saveLockAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveLockAsync(entry: LockedAccountEntry): Promise<LockedAccountEntry> {
    this.lockedAccounts.set(entry.userId, entry);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_security_account_locks (user_id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [entry.userId, JSON.stringify(entry)],
      );
    }
    return entry;
  }

  /**
   * @description Executes saveElevation operation.
   * @returns Operation result.
   */
  saveElevation(entry: TempElevationEntry): TempElevationEntry {
    this.elevations.set(entry.userId, entry);
    return entry;
  }

  /**
   * @description Executes saveElevationAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveElevationAsync(entry: TempElevationEntry): Promise<TempElevationEntry> {
    this.elevations.set(entry.userId, entry);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_security_account_elevations (user_id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [entry.userId, JSON.stringify(entry)],
      );
    }
    return entry;
  }

  /**
   * @description Executes getLock operation.
   * @returns Operation result.
   */
  getLock(userId: string): LockedAccountEntry | undefined {
    return this.lockedAccounts.get(userId);
  }

  /**
   * @description Executes getElevation operation.
   * @returns Operation result.
   */
  getElevation(userId: string): TempElevationEntry | undefined {
    return this.elevations.get(userId);
  }
}
