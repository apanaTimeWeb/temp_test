// FLOW: Feature form/API boundary -> superadmin_security/security_password_policy/schemas/SuperadminSecurityPasswordPolicyPolicySchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Security Policy Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

export const SUPERADMIN_SECURITY_PASSWORD_SCHEMA = z.object(
  {
    upper: z.boolean({
      required_error: 'SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE',
      invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE',
    }),
    symbol: z.boolean({
      required_error: 'SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE',
      invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE',
    }),
    length: z
      .number({
        required_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
        invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
      })
      .int('SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(12, 'SUPERADMIN_SECURITY.VALIDATION.PASSWORD_LENGTH_MUST_BE_AT_LEAST_8_CHARACTERS')
      .max(128, 'SUPERADMIN_SECURITY.VALIDATION.PASSWORD_LENGTH_MUST_BE_128_CHARACTERS_OR_FEWER'),
    expiry: z
      .number({
        required_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
        invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
      })
      .int('SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(1, 'SUPERADMIN_SECURITY.VALIDATION.PASSWORD_EXPIRY_MUST_BE_AT_LEAST_ONE_DAY')
      .max(365, 'SUPERADMIN_SECURITY.VALIDATION.PASSWORD_EXPIRY_CANNOT_EXCEED_365_DAYS'),
    requireNumbers: z.boolean().default(true),
    requireLowercase: z.boolean().default(true),
    preventHistoryCount: z
      .number({
        required_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
        invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
      })
      .int('SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(1)
      .max(24)
      .default(5),
    hashingAlgorithm: z.enum(['Argon2id', 'bcrypt']).default('Argon2id'),
  },
  {
    required_error: 'SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA',
    invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA',
  },
);

export const PasswordPolicyResponseSchema = SUPERADMIN_SECURITY_PASSWORD_SCHEMA.extend({
  updatedAt: z.string().optional(),
});
