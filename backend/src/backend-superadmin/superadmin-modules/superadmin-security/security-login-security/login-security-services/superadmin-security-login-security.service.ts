// RESPONSIBILITY: Application service for security-login-security: orchestrates SuperadminSecurityLoginSecurityReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityLoginSecurityCommandController | SuperadminSecurityLoginSecurityQueryController -> SuperadminSecurityLoginSecurityService -> SuperadminSecurityLoginSecurityReadRepository

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityLoginSecurityNotFoundException,
  SuperadminSecurityLoginSecurityValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import {
  SuperadminSecurityLoginSecurityReadRepository,
  type LockedAccountRecord,
  type LockedAccountsPaginationMeta,
  type LoginSecurityAuditMeta,
  type SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.js';

export type SuperadminSecurityLoginPolicy = SuperadminSecurityLoginPolicyRecord;
export type { LockedAccountRecord, LockedAccountsPaginationMeta };

export interface LoginSecurityActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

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

export const SuperadminSecurityLoginPolicySchema = z
  .object({
    maxFailed: z.coerce.number().int().min(1).max(20),
    lockDuration: z.coerce.number().int().min(1).max(1440),
    sessionTimeout: z.coerce.number().int().min(1).max(10080),
    forceLogout: z.boolean(),
    progressiveDelay: z.boolean().default(true),
    ipAutoQuarantine: z.boolean().default(true),
    captchaTrigger: z.boolean().default(true),
    singleConcurrentSession: z.boolean().default(true),
    inviteExpiryHours: z.coerce
      .number()
      .int()
      .pipe(z.union([z.literal(24), z.literal(48), z.literal(72)]))
      .default(24),
    resetTokenExpiryMins: z.coerce.number().int().min(5).max(60).default(15),
    suspiciousTravelAlert: z.boolean().default(true),
  })
  .strict();

const LockedAccountsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

function normalizeStoredPolicy(
  raw: Partial<SuperadminSecurityLoginPolicyRecord>,
): SuperadminSecurityLoginPolicyRecord {
  const invite = raw.inviteExpiryHours === 48 || raw.inviteExpiryHours === 72 ? raw.inviteExpiryHours : 24;
  return {
    maxFailed: typeof raw.maxFailed === 'number' ? raw.maxFailed : DEFAULT_POLICY_VALUES.maxFailed,
    lockDuration: typeof raw.lockDuration === 'number' ? raw.lockDuration : DEFAULT_POLICY_VALUES.lockDuration,
    sessionTimeout:
      typeof raw.sessionTimeout === 'number' ? raw.sessionTimeout : DEFAULT_POLICY_VALUES.sessionTimeout,
    forceLogout:
      typeof raw.forceLogout === 'boolean' ? raw.forceLogout : DEFAULT_POLICY_VALUES.forceLogout,
    progressiveDelay:
      typeof raw.progressiveDelay === 'boolean'
        ? raw.progressiveDelay
        : DEFAULT_POLICY_VALUES.progressiveDelay,
    ipAutoQuarantine:
      typeof raw.ipAutoQuarantine === 'boolean'
        ? raw.ipAutoQuarantine
        : DEFAULT_POLICY_VALUES.ipAutoQuarantine,
    captchaTrigger:
      typeof raw.captchaTrigger === 'boolean' ? raw.captchaTrigger : DEFAULT_POLICY_VALUES.captchaTrigger,
    singleConcurrentSession:
      typeof raw.singleConcurrentSession === 'boolean'
        ? raw.singleConcurrentSession
        : DEFAULT_POLICY_VALUES.singleConcurrentSession,
    inviteExpiryHours: invite,
    resetTokenExpiryMins:
      typeof raw.resetTokenExpiryMins === 'number'
        ? raw.resetTokenExpiryMins
        : DEFAULT_POLICY_VALUES.resetTokenExpiryMins,
    suspiciousTravelAlert:
      typeof raw.suspiciousTravelAlert === 'boolean'
        ? raw.suspiciousTravelAlert
        : DEFAULT_POLICY_VALUES.suspiciousTravelAlert,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString(),
  };
}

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

  /**
   * @description Retrieves the persisted login security policy.
   */
  async getPolicy(actor: LoginSecurityActorContext): Promise<SuperadminSecurityLoginPolicy> {
    assertSuperadminActor(actor, 'superadmin.security.login.view', 'SECURITY.LOGIN.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.savePolicyAsync(
          {
            ...DEFAULT_POLICY_VALUES,
            updatedAt: new Date().toISOString(),
          },
          this.toAuditMeta(actor),
        );
      }
      throw new SuperadminSecurityLoginSecurityNotFoundException(
        'SECURITY.LOGIN.NOT_FOUND',
        'No login security policy has been configured yet.',
      );
    }
    return normalizeStoredPolicy(policy);
  }

  /**
   * @description Validates and persists the login security policy.
   */
  async updatePolicy(
    actor: LoginSecurityActorContext,
    rawInput: unknown,
  ): Promise<SuperadminSecurityLoginPolicy> {
    assertSuperadminActor(actor, 'superadmin.security.login.update', 'SECURITY.LOGIN.FORBIDDEN');
    const parsed = SuperadminSecurityLoginPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        'SECURITY.LOGIN.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextPolicy: SuperadminSecurityLoginPolicy = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy, this.toAuditMeta(actor));
  }

  /**
   * @description Lists paginated locked accounts from PostgreSQL.
   */
  async listLockedAccounts(actor: LoginSecurityActorContext, rawQuery: Record<string, unknown> = {}) {
    assertSuperadminActor(actor, 'superadmin.security.login.view', 'SECURITY.LOGIN.FORBIDDEN');
    const parsed = LockedAccountsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        'SECURITY.LOGIN.INVALID_QUERY',
        'Invalid locked accounts pagination query parameters.',
      );
    }
    const result = await this.repo.findLockedAccountsAsync(parsed.data.page, parsed.data.limit);
    return {
      total: result.meta.total,
      items: result.items,
      meta: result.meta,
    };
  }

  /**
   * @description Unlocks a locked account in PostgreSQL.
   */
  async unlockAccount(actor: LoginSecurityActorContext, id: string) {
    assertSuperadminActor(actor, 'superadmin.security.login.update', 'SECURITY.LOGIN.FORBIDDEN');
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || cleanId.length > 128) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        'SECURITY.LOGIN.INVALID_ACCOUNT_ID',
        'Locked account id must be a non-empty string up to 128 characters.',
      );
    }
    return this.repo.unlockLockedAccountAsync(cleanId, this.toAuditMeta(actor));
  }

  /**
   * @description Records recovery link dispatch for a locked account in PostgreSQL.
   */
  async sendRecoveryLink(actor: LoginSecurityActorContext, id: string) {
    assertSuperadminActor(actor, 'superadmin.security.login.update', 'SECURITY.LOGIN.FORBIDDEN');
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || cleanId.length > 128) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        'SECURITY.LOGIN.INVALID_ACCOUNT_ID',
        'Locked account id must be a non-empty string up to 128 characters.',
      );
    }
    return this.repo.markRecoveryLinkSentAsync(cleanId, this.toAuditMeta(actor));
  }
}
