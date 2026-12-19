import { z } from 'zod';

/** Limits mirrored 1:1 from backend PublicAuthPasswordRecoveryRequestDto. */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_FIELD_LIMITS = {
  IDENTITY_MAX: 255,
} as const;

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthPasswordRecoverySchemaMessages {
  identityRequired: string;
  identityMax?: string;
}

/** Preserve the observed single required identity field mirrored with backend DTO max length. */
export const createPublicAuthPasswordRecoverySchema = (messages: PublicAuthPasswordRecoverySchemaMessages) =>
  z.object({
    identity: z
      .string()
      .trim()
      .min(1, messages.identityRequired)
      .max(PUBLIC_AUTH_PASSWORD_RECOVERY_FIELD_LIMITS.IDENTITY_MAX, messages.identityMax ?? messages.identityRequired),
  });

/** Form values inferred from the module-owned Zod schema. */
export type PublicAuthPasswordRecoveryFormData = z.infer<ReturnType<typeof createPublicAuthPasswordRecoverySchema>>;
