import { z } from 'zod';

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthRegistrationSchemaMessages {
  ownerNameMin: string;
  ownerNameMax?: string;
  libraryNameRequired: string;
  libraryNameMax?: string;
  emailRequired: string;
  emailInvalid: string;
  emailMax?: string;
  phoneRequired: string;
  phoneInvalid: string;
  passwordMin: string;
  passwordMax?: string;
  passwordUppercase: string;
  passwordNumber: string;
  confirmPasswordRequired: string;
  passwordMismatch: string;
}

/** Limits mirrored 1:1 from backend PublicAuthRegistrationRequestDto. */
export const PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS = {
  OWNER_NAME_MIN: 2,
  OWNER_NAME_MAX: 120,
  LIBRARY_NAME_MIN: 2,
  LIBRARY_NAME_MAX: 160,
  EMAIL_MAX: 255,
  PHONE_MAX: 15,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
} as const;

const passwordSchema = (
  messages: Pick<
    PublicAuthRegistrationSchemaMessages,
    'passwordMin' | 'passwordMax' | 'passwordUppercase' | 'passwordNumber'
  >,
) =>
  z
    .string()
    .min(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.PASSWORD_MIN, messages.passwordMin)
    .max(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.PASSWORD_MAX, messages.passwordMax ?? messages.passwordMin)
    .regex(/[A-Z]/, messages.passwordUppercase)
    .regex(/[0-9]/, messages.passwordNumber);

/**
 * Validate the six visible registration fields matching backend PublicAuthRegistrationRequestDto bounds.
 * Confirmation password is client-only and excluded from the submitted API payload.
 */
export const createPublicAuthRegistrationSchema = (messages: PublicAuthRegistrationSchemaMessages) =>
  z
    .object({
      ownerName: z
        .string()
        .trim()
        .min(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.OWNER_NAME_MIN, messages.ownerNameMin)
        .max(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.OWNER_NAME_MAX, messages.ownerNameMax ?? messages.ownerNameMin),
      libraryName: z
        .string()
        .trim()
        .min(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.LIBRARY_NAME_MIN, messages.libraryNameRequired)
        .max(
          PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.LIBRARY_NAME_MAX,
          messages.libraryNameMax ?? messages.libraryNameRequired,
        ),
      email: z
        .string()
        .trim()
        .min(1, messages.emailRequired)
        .max(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.EMAIL_MAX, messages.emailMax ?? messages.emailInvalid)
        .email(messages.emailInvalid),
      phone: z
        .string()
        .trim()
        .min(1, messages.phoneRequired)
        .regex(/^\+91\s?\d{10}$/, messages.phoneInvalid),
      password: passwordSchema(messages),
      confirmPassword: z
        .string()
        .min(1, messages.confirmPasswordRequired)
        .max(PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.PASSWORD_MAX, messages.passwordMax ?? messages.confirmPasswordRequired),
    })
    .refine((values) => values.password === values.confirmPassword, {
      message: messages.passwordMismatch,
      path: ['confirmPassword'],
    });

/** Form values inferred from the module-owned Zod schema. */
export type PublicAuthRegistrationFormData = z.infer<ReturnType<typeof createPublicAuthRegistrationSchema>>;
