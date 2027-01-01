import { z } from 'zod';
import type { PublicAuthPasswordResetSchemaMessages } from '@/app/frontend_public_auth/auth_password_reset/types/public_auth_password_reset.types';

/** Limits mirrored 1:1 from backend PublicAuthPasswordResetRequestDto. */
export const PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS = {
  IDENTITY_MAX: 254,
  OTP_LENGTH: 6,
  PASSWORD_MIN: 12,
  PASSWORD_MAX: 128,
} as const;

const passwordSchema = (
  m: Pick<PublicAuthPasswordResetSchemaMessages, 'passwordMin' | 'passwordMax' | 'passwordUppercase' | 'passwordNumber'>,
) =>
  z
    .string()
    .min(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MIN, m.passwordMin)
    .max(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX, m.passwordMax ?? m.passwordMin)
    .regex(/[A-Z]/, m.passwordUppercase)
    .regex(/[0-9]/, m.passwordNumber);

/** Validate identity, 6-digit OTP, and password reset confirmation fields matching backend DTO limits. */
export const createPublicAuthResetPasswordSchema = (m: PublicAuthPasswordResetSchemaMessages) =>
  z
    .object({
      identity: z
        .string()
        .trim()
        .min(1, m.identityRequired)
        .max(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.IDENTITY_MAX, m.identityMax),
      otp: z
        .string()
        .length(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.OTP_LENGTH, m.otpLength)
        .regex(/^\d{6}$/, m.otpDigits),
      newPassword: passwordSchema(m),
      confirmPassword: z
        .string()
        .min(1, m.confirmPasswordRequired)
        .max(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX, m.passwordMax ?? m.confirmPasswordRequired),
    })
    .refine((v) => v.newPassword === v.confirmPassword, {
      message: m.passwordMismatch,
      path: ['confirmPassword'],
    });
