// RESPONSIBILITY: Pure domain models for password recovery (Rule 89).
// FLOW: Mapper -> Domain -> Service
export interface PublicAuthPasswordRecoveryIdentityMatchDomain {
  readonly userId: string;
  readonly channel: 'EMAIL' | 'PHONE';
}

export interface PublicAuthPasswordRecoveryResultDomain {
  readonly accepted: boolean;
  readonly idempotencyKey: string | null;
}
