// RESPONSIBILITY: Shared domain types and repository port interfaces for security-password-policy.
// FLOW: constants/dto/mappers/service/repository -> superadmin-security-password-policy-types.ts

export type PasswordHashingAlgorithm = 'Argon2id' | 'bcrypt';

export interface SuperadminSecurityPasswordPolicyRecord {
  readonly upper: boolean;
  readonly symbol: boolean;
  readonly length: number;
  readonly expiry: number;
  readonly requireNumbers: boolean;
  readonly requireLowercase: boolean;
  readonly preventHistoryCount: number;
  readonly hashingAlgorithm: PasswordHashingAlgorithm;
  readonly updatedAt: string;
}

export type SuperadminSecurityPasswordPolicy = SuperadminSecurityPasswordPolicyRecord;

export interface PasswordPolicyAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

export interface PasswordPolicyActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface PasswordPolicyRepositoryPort {
  hasLiveDatabase(): boolean;
  getPolicyAsync(): Promise<Partial<SuperadminSecurityPasswordPolicyRecord> | null>;
  savePolicyAsync(
    policy: SuperadminSecurityPasswordPolicyRecord,
    auditMeta?: PasswordPolicyAuditMeta,
  ): Promise<SuperadminSecurityPasswordPolicyRecord>;
}
