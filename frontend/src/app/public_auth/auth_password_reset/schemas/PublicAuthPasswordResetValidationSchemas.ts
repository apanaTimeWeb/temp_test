import { z } from 'zod';

/** Limits mirrored 1:1 from backend PublicAuthPasswordResetRequestDto. */
export const PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS = {
  OTP_LENGTH: 6,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
} as const;

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthPasswordResetSchemaMessages {
  otpLength: string;
  otpDigits: string;
  passwordMin: string;
  passwordMax?: string;
  passwordUppercase: string;
  passwordNumber: string;
  confirmPasswordRequired: string;
  passwordMismatch: string;
}

const passwordSchema = (
  m: Pick<PublicAuthPasswordResetSchemaMessages, 'passwordMin' | 'passwordMax' | 'passwordUppercase' | 'passwordNumber'>,
) =>
  z
    .string()
    .min(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MIN, m.passwordMin)
    .max(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX, m.passwordMax ?? m.passwordMin)
    .regex(/[A-Z]/, m.passwordUppercase)
    .regex(/[0-9]/, m.passwordNumber);

/** Validate the 6-digit OTP and password reset confirmation fields matching backend DTO limits. */
export const createPublicAuthResetPasswordSchema = (m: PublicAuthPasswordResetSchemaMessages) =>
  z
    .object({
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

/** Form values inferred from the module-owned Zod schema. */
export type PublicAuthResetPasswordFormData = z.infer<ReturnType<typeof createPublicAuthResetPasswordSchema>>;
