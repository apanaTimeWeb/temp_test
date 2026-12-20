// RESPONSIBILITY: Owner-local TypeScript contracts for security-login-security.
// FLOW: repositories/services/mappers -> superadmin-security-login-security-types.ts

export interface SuperadminSecurityLoginPolicyRecord {
  readonly maxFailed: number;
  readonly lockDuration: number;
  readonly sessionTimeout: number;
  readonly forceLogout: boolean;
  readonly progressiveDelay: boolean;
  readonly ipAutoQuarantine: boolean;
  readonly captchaTrigger: boolean;
  readonly singleConcurrentSession: boolean;
  readonly inviteExpiryHours: 24 | 48 | 72;
  readonly resetTokenExpiryMins: number;
  readonly suspiciousTravelAlert: boolean;
  readonly updatedAt: string;
}

export interface LockedAccountRecord {
  readonly id: string;
  readonly email: string;
  readonly role: string;
  readonly failedCount: number;
  readonly lockedAt: string;
  readonly ip: string;
  readonly reason: string;
  readonly recoverySentAt?: string;
}

export interface LockedAccountsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface LoginSecurityAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

export interface LoginSecurityActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
