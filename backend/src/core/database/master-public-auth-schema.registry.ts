// RESPONSIBILITY: Explicit MASTER_DB schema registration for public_auth tables.
import { PublicAuthRegistrationEntity } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration.entity.js';
import { PublicAuthAccountRegistrationCreateTable1796600000001 } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-migrations/1796600000001-PublicAuthAccountRegistration-CreateTable.js';
import { PublicAuthPasswordResetOtpEntity } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-reset-otp.entity.js';
import { PublicAuthPasswordRecoveryCreateOtpsTable1796600000002 } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-migrations/1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.js';

export const MASTER_PUBLIC_AUTH_ENTITIES = [
  PublicAuthRegistrationEntity,
  PublicAuthPasswordResetOtpEntity,
];

export const MASTER_PUBLIC_AUTH_MIGRATIONS = [
  PublicAuthAccountRegistrationCreateTable1796600000001,
  PublicAuthPasswordRecoveryCreateOtpsTable1796600000002,
];
