import { z } from 'zod';
import { PUBLIC_AUTH_ROLE_IDS } from '@/app/frontend_public_auth/auth_sign_in/constants/public_auth_sign_in.constants';
import type { PublicAuthSignInSchemaMessages } from '@/app/frontend_public_auth/auth_sign_in/types/public_auth_sign_in.types';

/** Limits mirrored 1:1 from backend PublicAuthSignInRequestDto. */
export const PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS = {
  EMAIL_MAX: 255,
  PASSWORD_MAX: 255,
} as const;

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
    role: z.enum(PUBLIC_AUTH_ROLE_IDS).optional(),
  });
