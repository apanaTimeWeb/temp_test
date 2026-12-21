import { z } from 'zod';
import type { PublicAuthPasswordRecoverySchemaMessages } from '@/app/frontend_public_auth/auth_password_recovery/types/public_auth_password_recovery.types';

/** Limits mirrored 1:1 from backend PublicAuthPasswordRecoveryRequestDto. */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_FIELD_LIMITS = {
  IDENTITY_MAX: 255,
} as const;

/** Preserve the observed single required identity field mirrored with backend DTO max length. */
export const createPublicAuthPasswordRecoverySchema = (messages: PublicAuthPasswordRecoverySchemaMessages) =>
  z.object({
    identity: z
      .string()
      .trim()
      .min(1, messages.identityRequired)
      .max(PUBLIC_AUTH_PASSWORD_RECOVERY_FIELD_LIMITS.IDENTITY_MAX, messages.identityMax ?? messages.identityRequired),
  });
