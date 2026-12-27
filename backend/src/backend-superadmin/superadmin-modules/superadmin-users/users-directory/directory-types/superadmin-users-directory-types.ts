// RESPONSIBILITY: Type definitions and repository/audit ports for users-directory.
// FLOW: Controllers/Services/Repositories -> superadmin-users-directory-types.ts

export type SuperadminDirectoryRole = 'SuperAdmin' | 'Admin' | 'Manager';
export type SuperadminUserStatus = 'Active' | 'Locked' | 'Suspended';

export interface SuperadminDirectoryUserRecord {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly phone?: string;
  readonly role: SuperadminDirectoryRole;
  readonly libraryId?: string;
  readonly branch: string;
  readonly twoFactor: boolean;
  readonly status: SuperadminUserStatus;
  readonly isTemporaryPassword?: boolean;
  readonly lastLoginAt?: string;
  readonly updatedAt: string;
}

export interface UsersDirectoryKpiSummary {
  readonly totalUsers: number;
  readonly activeCount: number;
  readonly lockedCount: number;
  readonly twoFactorEnabledCount: number;
  readonly superAdminCount: number;
}

export interface UsersDirectoryActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId: string;
  readonly ipAddress?: string | null;
}

export interface UsersDirectoryAuditPort {
  record(entry: {
    actor: UsersDirectoryActorContext;
    operation: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
}

export interface UsersDirectoryListQueryFilters {
  readonly search?: string;
  readonly role?: string;
  readonly status?: string;
  readonly twoFactor?: 'all' | 'enabled' | 'disabled';
  readonly branch?: string;
  readonly page: number;
  readonly limit: number;
}

export interface UsersDirectoryRepositoryPort {
  allAsync(): Promise<readonly SuperadminDirectoryUserRecord[]>;
  findByIdAsync(id: string): Promise<SuperadminDirectoryUserRecord | null>;
  findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminDirectoryUserRecord[]>;
  findByUsernameOrEmailAsync(username: string, email: string): Promise<SuperadminDirectoryUserRecord | null>;
  listAsync(filters: UsersDirectoryListQueryFilters): Promise<{
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
    summary: UsersDirectoryKpiSummary;
  }>;
  saveWithAuditAsync(params: {
    record: SuperadminDirectoryUserRecord;
    operation: 'CREATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS';
    actor: UsersDirectoryActorContext;
    passwordHash?: string;
    isTemporaryPassword?: boolean;
  }): Promise<void>;
  updateByIdAsync(
    id: string,
    patch: Partial<Pick<SuperadminDirectoryUserRecord, 'name' | 'username' | 'email' | 'role' | 'branch' | 'twoFactor' | 'status'>>,
    actor: UsersDirectoryActorContext,
    operation: 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS',
  ): Promise<SuperadminDirectoryUserRecord | undefined>;
  softDeleteByIdAsync(
    id: string,
    actor: UsersDirectoryActorContext,
  ): Promise<SuperadminDirectoryUserRecord | undefined>;
  recordWhatsappDispatchAsync(params: {
    actor: UsersDirectoryActorContext;
    eligibleUserIds: readonly string[];
    skippedCount: number;
    messageLength: number;
  }): Promise<void>;
  listLibrariesAsync(search?: string): Promise<ReadonlyArray<{ id: string; name: string; code: string; city: string }>>;
}

export interface DirectoryUserSessionItem {
  readonly sessionId: string;
  readonly device: string;
  readonly startedAt: string;
  readonly lastSeenAt: string;
  readonly expiresAt?: string;
}

export interface DirectoryUserLoginAttemptItem {
  readonly id: string;
  readonly timestamp: string;
  readonly ip: string;
  readonly device: string;
  readonly browser: string;
  readonly location?: string;
  readonly status: 'SUCCESS' | 'FAILED';
  readonly failureReason?: string;
}

export interface DirectoryUserSecurityDetail {
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly status: SuperadminUserStatus;
  readonly isLocked: boolean;
  readonly lockReason?: string;
  readonly mfaEnabled: boolean;
  readonly isTemporaryPassword: boolean;
  readonly activeSessions: readonly DirectoryUserSessionItem[];
  readonly loginHistory: readonly DirectoryUserLoginAttemptItem[];
}

export interface UsersDirectorySecurityRepositoryPort {
  getSecurityDetailAsync(userId: string): Promise<DirectoryUserSecurityDetail>;
  lockAccountAsync(params: { userId: string; locked: boolean; reason: string; actor: UsersDirectoryActorContext }): Promise<{ userId: string; locked: boolean; reason: string; revokedSessions: number; lockedAt: string }>;
  markPasswordResetAsync(userId: string, actor: UsersDirectoryActorContext): Promise<{ userId: string; email: string; temporaryPasswordRequired: true; emailDispatched: false; message: string }>;
  resetMfaAsync(userId: string, actor: UsersDirectoryActorContext): Promise<{ userId: string; mfaEnabled: false }>;
  revokeSessionAsync(userId: string, sessionId: string, actor: UsersDirectoryActorContext): Promise<{ userId: string; sessionId: string; revokedCount: number }>;
  revokeAllSessionsAsync(userId: string, actor: UsersDirectoryActorContext): Promise<{ userId: string; revokedCount: number }>;
}
