// RESPONSIBILITY: Shared domain types and repository port interfaces for security-mfa.
// FLOW: constants/dto/mappers/service/repository -> superadmin-security-mfa-types.ts

export type MfaMethodCode = 'TOTP' | 'SMS_OTP' | 'EMAIL_OTP' | 'WEBAUTHN';

export type MfaEnrollmentRole = 'SuperAdmin' | 'Admin' | 'BranchManager';
export type MfaEnrollmentRoleFilter = 'All' | 'SuperAdmin' | 'Admin';
export type MfaEnrollmentStatus = 'Enforced' | 'Active' | 'Pending_Grace' | 'Exempt';

export interface SuperadminSecurityMfaPolicyRecord {
  readonly enabled: boolean;
  readonly enforcedForSuperadmin: boolean;
  readonly enforcedForLibraryAdmin: boolean;
  readonly stepUpAuth: boolean;
  readonly allowedMethods: readonly MfaMethodCode[];
  readonly graceLogins: number;
  readonly updatedAt: string;
}

export type SuperadminSecurityMfaPolicy = SuperadminSecurityMfaPolicyRecord;

export interface MfaRecoveryCodesRecord {
  readonly codes: readonly string[];
  readonly generatedAt: string;
}

export interface MfaEnrollmentRecord {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: MfaEnrollmentRole;
  readonly mfaEnabled: boolean;
  readonly method: string;
  readonly enrolledAt: string;
  readonly lastVerified: string;
  readonly status: MfaEnrollmentStatus;
}

export interface MfaEnrollmentsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface MfaEnrollmentsListResult {
  readonly total: number;
  readonly items: MfaEnrollmentRecord[];
  readonly meta: MfaEnrollmentsPaginationMeta;
}

export interface MfaTestAuthResult {
  readonly challenged: true;
  readonly id: string;
  readonly lastVerified: string;
  readonly email: string;
}

export interface MfaAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

export interface MfaActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface MfaEnrollmentsQueryInput {
  readonly page: number;
  readonly limit: number;
  readonly role: MfaEnrollmentRoleFilter;
  readonly search?: string;
}

export interface MfaRepositoryPort {
  hasLiveDatabase(): boolean;
  getPolicyAsync(): Promise<Partial<SuperadminSecurityMfaPolicyRecord> | null>;
  savePolicyAsync(
    policy: SuperadminSecurityMfaPolicyRecord,
    auditMeta?: MfaAuditMeta,
  ): Promise<SuperadminSecurityMfaPolicyRecord>;
  getRecoveryCodesAsync(): Promise<MfaRecoveryCodesRecord | null>;
  saveRecoveryCodesAsync(
    record: MfaRecoveryCodesRecord,
    auditMeta: MfaAuditMeta,
  ): Promise<MfaRecoveryCodesRecord>;
  findEnrollmentsAsync(query: MfaEnrollmentsQueryInput): Promise<{
    items: MfaEnrollmentRecord[];
    meta: MfaEnrollmentsPaginationMeta;
  }>;
  recordTestAuthAsync(id: string, auditMeta: MfaAuditMeta): Promise<MfaTestAuthResult>;
}
