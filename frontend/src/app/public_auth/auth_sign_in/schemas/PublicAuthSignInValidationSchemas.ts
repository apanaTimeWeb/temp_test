import { z } from 'zod';
import { PUBLIC_AUTH_ROLE_IDS } from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

/** Limits mirrored 1:1 from backend PublicAuthSignInRequestDto. */
export const PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS = {
  EMAIL_MAX: 255,
  PASSWORD_MAX: 255,
} as const;

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthSignInSchemaMessages {
  emailRequired: string;
  emailMax?: string;
  passwordRequired: string;
  passwordMax?: string;
}

/** Validate the sign-in form mirrored with backend PublicAuthSignInRequestDto limits. */
export const createPublicAuthLoginSchema = (messages: PublicAuthSignInSchemaMessages) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .max(PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS.EMAIL_MAX, messages.emailMax ?? messages.emailRequired),
    password: z
      .string()
      .min(1, messages.passwordRequired)
      .max(PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS.PASSWORD_MAX, messages.passwordMax ?? messages.passwordRequired),
    role: z.enum(PUBLIC_AUTH_ROLE_IDS),
  });

/** Form values inferred from the module-owned Zod schema. */
export type PublicAuthLoginFormData = z.infer<ReturnType<typeof createPublicAuthLoginSchema>>;
