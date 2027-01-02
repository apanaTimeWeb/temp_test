import type { ManagerPasswordPolicyRule } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { z } from 'zod';

export const DEFAULT_MANAGER_PASSWORD_POLICY: ManagerPasswordPolicyRule = {
  minLength: 12,
  requireUpper: true,
  requireLower: true,
  requireNumbers: true,
  requireSymbol: true,
  expiryDays: 90,
};

/** Builds a dynamic password policy Zod schema from live `superadmin_security_password_policy_records` (defaulting to min 12 + all 4 classes). */
export function buildChangePasswordSchema(passwordPolicy?: ManagerPasswordPolicyRule | null) {
  const minLength = Math.min(128, Math.max(8, passwordPolicy?.minLength ?? DEFAULT_MANAGER_PASSWORD_POLICY.minLength));
  const requireUpper = passwordPolicy?.requireUpper ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireUpper;
  const requireLower = passwordPolicy?.requireLower ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireLower;
  const requireNumbers = passwordPolicy?.requireNumbers ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireNumbers;
  const requireSymbol = passwordPolicy?.requireSymbol ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireSymbol;

  return z
    .object({
      currentPassword: z.string().min(1, 'Current password is required').max(128, 'Password cannot exceed 128 characters'),
      newPassword: z
        .string()
        .min(minLength, `Password must be at least ${minLength} characters long`)
        .max(128, 'Password cannot exceed 128 characters')
        .superRefine((val, ctx) => {
          if (requireUpper && !/[A-Z]/.test(val)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Password must contain at least one uppercase letter' });
          }
          if (requireLower && !/[a-z]/.test(val)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Password must contain at least one lowercase letter' });
          }
          if (requireNumbers && !/[0-9]/.test(val)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Password must contain at least one number' });
          }
          if (requireSymbol && !/[^A-Za-z0-9]/.test(val)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'Password must contain at least one special character (@#$!%*?&)',
            });
          }
        }),
      confirmPassword: z.string().min(1, 'Please confirm your new password').max(128, 'Password cannot exceed 128 characters'),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: 'New password and confirmation do not match',
      path: ['confirmPassword'],
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'New password cannot be the same as current password',
      path: ['newPassword'],
    });
}

/** Canonical default password policy aligned 1:1 with backend DTO and guard helper (12–128 chars, upper, lower, digit, symbol). */
export const changePasswordSchema = buildChangePasswordSchema(DEFAULT_MANAGER_PASSWORD_POLICY);

export const twoFactorVerificationSchema = z.object({
  totpCode: z
    .string()
    .length(6, 'Authentication code must be exactly 6 digits')
    .regex(/^[0-9]+$/, 'Code must contain only digits'),
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type TwoFactorVerificationInput = z.infer<typeof twoFactorVerificationSchema>;
