// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';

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

  saveLock(entry: LockedAccountEntry): LockedAccountEntry {
    this.lockedAccounts.set(entry.userId, entry);
    return entry;
  }

  saveElevation(entry: TempElevationEntry): TempElevationEntry {
    this.elevations.set(entry.userId, entry);
    return entry;
  }

  getLock(userId: string): LockedAccountEntry | undefined {
    return this.lockedAccounts.get(userId);
  }

  getElevation(userId: string): TempElevationEntry | undefined {
    return this.elevations.get(userId);
  }
}
