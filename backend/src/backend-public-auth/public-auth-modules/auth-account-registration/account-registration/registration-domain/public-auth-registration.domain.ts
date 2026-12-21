// RESPONSIBILITY: Pure domain model for public auth account registration (Rule 89, Rule 115).
// FLOW: PublicAuthRegistrationMapper -> PublicAuthRegistrationDomain -> Service

import type { PublicAuthRegistrationStatus } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

/** Framework-free domain projection of a `public_auth_registrations` record. */
export interface PublicAuthRegistrationDomain {
  /** Registration UUID (`public_auth_registrations.id`). */
  readonly registrationId: string;
  /** Provisioned owner account UUID (`public.users.id`). */
  readonly userId: string;
  /** Sanitized owner full name. */
  readonly ownerName: string;
  /** Sanitized library name. */
  readonly libraryName: string;
  /** Lowercase normalized owner email. */
  readonly email: string;
  /** Whitespace-normalized owner phone (`+91XXXXXXXXXX`). */
  readonly phone: string;
  /** Lifecycle status enum value. */
  readonly status: `${PublicAuthRegistrationStatus}`;
  /** Idempotency key bound to this registration intent. */
  readonly idempotencyKey: string;
  /** ISO-8601 UTC timestamp string. */
  readonly createdAt: string;
}
