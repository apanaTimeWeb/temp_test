// RESPONSIBILITY: Type definitions for users-directory.
// FLOW: SuperadminUsersDirectoryAuthorizationService | SuperadminUsersDirectoryBulkWhatsappDispatchService | SuperadminUsersDirectoryCommandController | SuperadminUsersDirectoryCommandResponseDto | +7 more -> superadmin-users-directory-types.ts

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
}
