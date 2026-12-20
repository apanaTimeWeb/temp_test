// RESPONSIBILITY: Application service for security-login-security: orchestrates SuperadminSecurityLoginSecurityReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityLoginSecurityCommandController | SuperadminSecurityLoginSecurityQueryController -> SuperadminSecurityLoginSecurityService -> SuperadminSecurityLoginSecurityReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-constants/superadmin-security-login-security-constants.js';
import {
  LockedAccountsQuerySchema,
  SuperadminSecurityLoginPolicySchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-dto/superadmin-security-login-security.dto.js';
import {
  SuperadminSecurityLoginSecurityNotFoundException,
  SuperadminSecurityLoginSecurityValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import { SuperadminSecurityLoginSecurityReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.js';

import type {
  LockedAccountRecord,
  LockedAccountsPaginationMeta,
  LoginSecurityActorContext,
  LoginSecurityAuditMeta,
  SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-types/superadmin-security-login-security-types.js';

export type SuperadminSecurityLoginPolicy = SuperadminSecurityLoginPolicyRecord;
export type { LockedAccountRecord, LockedAccountsPaginationMeta, LoginSecurityActorContext };
export { SuperadminSecurityLoginPolicySchema, LockedAccountsQuerySchema };

export interface LoginSecurityRepositoryPort {
  hasLiveDatabase(): boolean;
  getPolicyAsync(): Promise<Partial<SuperadminSecurityLoginPolicyRecord> | null>;
  savePolicyAsync(
    policy: SuperadminSecurityLoginPolicyRecord,
    auditMeta?: LoginSecurityAuditMeta,
  ): Promise<SuperadminSecurityLoginPolicyRecord>;
  findLockedAccountsAsync(
    page: number,
    limit: number,
  ): Promise<{ items: LockedAccountRecord[]; meta: LockedAccountsPaginationMeta }>;
  unlockLockedAccountAsync(
    id: string,
    auditMeta: LoginSecurityAuditMeta,
  ): Promise<{ unlocked: true; id: string }>;
  markRecoveryLinkSentAsync(
    id: string,
    auditMeta: LoginSecurityAuditMeta,
  ): Promise<{ sent: true; id: string; recoverySentAt: string }>;
}

const DEFAULT_POLICY_VALUES: Omit<SuperadminSecurityLoginPolicyRecord, 'updatedAt'> = {
  maxFailed: 5,
  lockDuration: 15,
  sessionTimeout: 60,
  forceLogout: false,
  progressiveDelay: true,
  ipAutoQuarantine: true,
  captchaTrigger: true,
  singleConcurrentSession: true,
  inviteExpiryHours: 24,
  resetTokenExpiryMins: 15,
  suspiciousTravelAlert: true,
};

function normalizeStoredPolicy(
  raw: Partial<SuperadminSecurityLoginPolicyRecord>,
): SuperadminSecurityLoginPolicyRecord {
  const invite = raw.inviteExpiryHours === 48 || raw.inviteExpiryHours === 72 ? raw.inviteExpiryHours : 24;
  return {
    maxFailed: typeof raw.maxFailed === 'number' ? raw.maxFailed : DEFAULT_POLICY_VALUES.maxFailed,
    lockDuration: typeof raw.lockDuration === 'number' ? raw.lockDuration : DEFAULT_POLICY_VALUES.lockDuration,
    sessionTimeout: typeof raw.sessionTimeout === 'number' ? raw.sessionTimeout : DEFAULT_POLICY_VALUES.sessionTimeout,
    forceLogout: typeof raw.forceLogout === 'boolean' ? raw.forceLogout : DEFAULT_POLICY_VALUES.forceLogout,
    progressiveDelay: typeof raw.progressiveDelay === 'boolean' ? raw.progressiveDelay : DEFAULT_POLICY_VALUES.progressiveDelay,
    ipAutoQuarantine: typeof raw.ipAutoQuarantine === 'boolean' ? raw.ipAutoQuarantine : DEFAULT_POLICY_VALUES.ipAutoQuarantine,
    captchaTrigger: typeof raw.captchaTrigger === 'boolean' ? raw.captchaTrigger : DEFAULT_POLICY_VALUES.captchaTrigger,
    singleConcurrentSession: typeof raw.singleConcurrentSession === 'boolean' ? raw.singleConcurrentSession : DEFAULT_POLICY_VALUES.singleConcurrentSession,
    inviteExpiryHours: invite,
    resetTokenExpiryMins: typeof raw.resetTokenExpiryMins === 'number' ? raw.resetTokenExpiryMins : DEFAULT_POLICY_VALUES.resetTokenExpiryMins,
    suspiciousTravelAlert: typeof raw.suspiciousTravelAlert === 'boolean' ? raw.suspiciousTravelAlert : DEFAULT_POLICY_VALUES.suspiciousTravelAlert,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString(),
  };
}

const { ERROR_CODES, PERMISSIONS, MAX_ACCOUNT_ID_LENGTH } = SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS;

@Injectable()
export class SuperadminSecurityLoginSecurityService {
  constructor(
    @Optional()
    private readonly repo: LoginSecurityRepositoryPort = new SuperadminSecurityLoginSecurityReadRepository(),
  ) {}

  private toAuditMeta(actor: LoginSecurityActorContext): LoginSecurityAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  /** Retrieves the persisted login security policy without mutating state on GET. */
  async getPolicy(actor: LoginSecurityActorContext): Promise<SuperadminSecurityLoginPolicy> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, ERROR_CODES.FORBIDDEN);
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      throw new SuperadminSecurityLoginSecurityNotFoundException(
        ERROR_CODES.NOT_FOUND,
        'No login security policy has been configured yet.',
        'errors.notFound',
      );
    }
    return normalizeStoredPolicy(policy);
  }

  /** Validates and persists the login security policy. */
  async updatePolicy(
    actor: LoginSecurityActorContext,
    rawInput: unknown,
  ): Promise<SuperadminSecurityLoginPolicy> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, ERROR_CODES.FORBIDDEN);
    const parsed = SuperadminSecurityLoginPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      const safeDetail = parsed.error.issues[0]?.message ?? 'Invalid login security policy payload.';
      throw new SuperadminSecurityLoginSecurityValidationException(
        ERROR_CODES.VALIDATION_FAILED,
        safeDetail,
        'errors.validationFailed',
      );
    }
    const nextPolicy: SuperadminSecurityLoginPolicy = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy, this.toAuditMeta(actor));
  }

  /** Lists paginated locked accounts from PostgreSQL. */
  async listLockedAccounts(
    actor: LoginSecurityActorContext,
    rawQuery: Record<string, unknown> = {},
  ): Promise<{ total: number; items: LockedAccountRecord[]; meta: LockedAccountsPaginationMeta }> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, ERROR_CODES.FORBIDDEN);
    const parsed = LockedAccountsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        ERROR_CODES.INVALID_QUERY,
        'Invalid locked accounts pagination query parameters.',
        'errors.invalidQuery',
      );
    }
    const result = await this.repo.findLockedAccountsAsync(parsed.data.page, parsed.data.limit);
    return { total: result.meta.total, items: result.items, meta: result.meta };
  }

  /** Unlocks a locked account in PostgreSQL. */
  async unlockAccount(actor: LoginSecurityActorContext, id: string): Promise<{ unlocked: true; id: string }> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, ERROR_CODES.FORBIDDEN);
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || cleanId.length > MAX_ACCOUNT_ID_LENGTH) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        ERROR_CODES.INVALID_ACCOUNT_ID,
        `Locked account id must be a non-empty string up to ${MAX_ACCOUNT_ID_LENGTH} characters.`,
        'errors.invalidAccountId',
      );
    }
    return this.repo.unlockLockedAccountAsync(cleanId, this.toAuditMeta(actor));
  }

  /** Records recovery link dispatch for a locked account in PostgreSQL. */
  async sendRecoveryLink(
    actor: LoginSecurityActorContext,
    id: string,
  ): Promise<{ sent: true; id: string; recoverySentAt: string }> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, ERROR_CODES.FORBIDDEN);
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || cleanId.length > MAX_ACCOUNT_ID_LENGTH) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        ERROR_CODES.INVALID_ACCOUNT_ID,
        `Locked account id must be a non-empty string up to ${MAX_ACCOUNT_ID_LENGTH} characters.`,
        'errors.invalidAccountId',
      );
    }
    return this.repo.markRecoveryLinkSentAsync(cleanId, this.toAuditMeta(actor));
  }
}
