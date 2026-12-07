// RESPONSIBILITY: Isolated repository and idempotency types for account registration (ISSUE-043).
// FLOW: Account registration services & repositories -> public-auth-registration.types.ts
export interface CreateRegistrationUserInput {
  readonly userId: string;
  readonly ownerName: string;
  readonly email: string;
  readonly phone: string;
  readonly passwordHash: string;
}

export interface CreateRegistrationRecordInput {
  readonly registrationId: string;
  readonly userId: string;
  readonly ownerName: string;
  readonly libraryName: string;
  readonly email: string;
  readonly phone: string;
  readonly idempotencyKey: string;
}

export interface RegistrationIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}
