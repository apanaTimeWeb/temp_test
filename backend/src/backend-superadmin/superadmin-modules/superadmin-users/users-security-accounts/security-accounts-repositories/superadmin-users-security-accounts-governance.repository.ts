// RESPONSIBILITY: Persistence layer for users-security-accounts (governance): parameterized data access on superadmin_security_account_locks, superadmin_security_account_elevations; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminUsersSecurityAccountsGovernanceService -> SuperadminUsersSecurityAccountsGovernanceRepository -> PostgreSQL (superadmin_security_account_locks, superadmin_security_account_elevations)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminUsersSecurityAccountsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';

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
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Enables isolated in-memory test mode.
   */
  seed(locks: readonly LockedAccountEntry[] = [], elevations: readonly TempElevationEntry[] = []): void {
    this.lockedAccounts.clear();
    this.elevations.clear();
    for (const l of locks) this.lockedAccounts.set(l.userId, l);
    for (const e of elevations) this.elevations.set(e.userId, e);
    this.seeded = true;
  }

  /**
   * @description Executes saveLock operation (in-memory).
   */
  saveLock(entry: LockedAccountEntry): LockedAccountEntry {
    this.lockedAccounts.set(entry.userId, entry);
    return entry;
  }

  /**
   * @description Persists an account lock record to PostgreSQL (or seeded test store).
   */
  async saveLockAsync(entry: LockedAccountEntry): Promise<LockedAccountEntry> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.lockedAccounts.set(entry.userId, entry);
        return entry;
      }
      throw new SuperadminUsersSecurityAccountsInternalException('USERS.SECURITY_ACCOUNTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_security_account_locks (user_id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [entry.userId, JSON.stringify(entry)],
      );
      this.lockedAccounts.set(entry.userId, entry);
      return entry;
    } catch (error) {
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes saveElevation operation (in-memory).
   */
  saveElevation(entry: TempElevationEntry): TempElevationEntry {
    this.elevations.set(entry.userId, entry);
    return entry;
  }

  /**
   * @description Persists a temporary elevation record to PostgreSQL (or seeded test store).
   */
  async saveElevationAsync(entry: TempElevationEntry): Promise<TempElevationEntry> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.elevations.set(entry.userId, entry);
        return entry;
      }
      throw new SuperadminUsersSecurityAccountsInternalException('USERS.SECURITY_ACCOUNTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_security_account_elevations (user_id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [entry.userId, JSON.stringify(entry)],
      );
      this.elevations.set(entry.userId, entry);
      return entry;
    } catch (error) {
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Reads an account lock from PostgreSQL (or seeded test store).
   */
  async getLockAsync(userId: string): Promise<LockedAccountEntry | undefined> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) return this.lockedAccounts.get(userId);
      throw new SuperadminUsersSecurityAccountsInternalException('USERS.SECURITY_ACCOUNTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_security_account_locks WHERE user_id = $1 LIMIT 1`,
        [userId],
      )) as Array<{ payload: LockedAccountEntry }>;
      return rows[0]?.payload;
    } catch (error) {
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Reads a temporary elevation from PostgreSQL (or seeded test store).
   */
  async getElevationAsync(userId: string): Promise<TempElevationEntry | undefined> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) return this.elevations.get(userId);
      throw new SuperadminUsersSecurityAccountsInternalException('USERS.SECURITY_ACCOUNTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_security_account_elevations WHERE user_id = $1 LIMIT 1`,
        [userId],
      )) as Array<{ payload: TempElevationEntry }>;
      return rows[0]?.payload;
    } catch (error) {
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  getLock(userId: string): LockedAccountEntry | undefined {
    return this.lockedAccounts.get(userId);
  }

  getElevation(userId: string): TempElevationEntry | undefined {
    return this.elevations.get(userId);
  }
}
