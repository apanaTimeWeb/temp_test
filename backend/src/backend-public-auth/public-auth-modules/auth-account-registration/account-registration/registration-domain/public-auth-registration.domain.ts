// RESPONSIBILITY: Pure domain model for public auth account registration (Rule 89).
// FLOW: PublicAuthRegistrationMapper -> PublicAuthRegistrationDomain -> Service
import type { PublicAuthRegistrationStatus } from '../registration-constants/public-auth-registration.constants.ts';

export interface PublicAuthRegistrationDomain {
  readonly registrationId: string;
  readonly userId: string;
  readonly ownerName: string;
  readonly libraryName: string;
  readonly email: string;
  readonly phone: string;
  readonly status: `${PublicAuthRegistrationStatus}`;
  readonly idempotencyKey: string;
  readonly createdAt: string;
}
