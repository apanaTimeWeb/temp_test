import { ADMIN_STAFF_DIRECTORY_INITIAL_STATUS_OPTIONS, ADMIN_STAFF_DIRECTORY_MANAGER_STATUS_OPTIONS } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import { z } from 'zod';


export const AdminStaffDirectoryBankDetailsSchema = z.object({
  accountNoMasked: z.string().trim().max(32).optional(),
  ifsc: z.string().trim().max(11).optional(),
  bankName: z.string().trim().max(80).optional(),
  upiId: z.string().trim().max(100).optional(),
});

export const AdminStaffDirectoryApiRecordSchema = z.object({
  id: z.union([z.string(), z.number()]),
  branchId: z.string().optional(),
  staffCode: z.string().nullable().optional(),
  name: z.string().trim().min(1),
  username: z.string().trim().min(1),
  email: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  branch: z.string().trim().min(1),
  role: z.string().optional(),
  baseSalaryMinor: z.string().optional(),
  currency: z.string().optional(),
  bankDetails: AdminStaffDirectoryBankDetailsSchema.nullable().optional(),
  photoUrl: z.string().nullable().optional(),
  status: z.enum(['Active', 'Suspended', 'Deactivated']),
  lastActive: z.string().trim().min(1),
});
export const AdminStaffDirectoryApiResponseSchema = z.array(AdminStaffDirectoryApiRecordSchema);
export type AdminStaffDirectoryApiRecord = z.infer<typeof AdminStaffDirectoryApiRecordSchema>;

export interface AdminStaffDirectoryCreateManagerValidationMessages {
  nameRequired: string;
  nameTooLong: string;
  usernameTooShort: string;
  usernameTooLong: string;
  emailInvalid: string;
  emailTooLong?: string;
  phoneInvalid: string;
  phoneTooLong: string;
  branchRequired: string;
  passwordInvalid?: string;
  passwordTooLong?: string;
  salaryMinorInvalid?: string;
  currencyInvalid?: string;
  accountMaskedInvalid?: string;
  ifscInvalid?: string;
}

export function createAdminStaffDirectoryCreateManagerSchema(messages: AdminStaffDirectoryCreateManagerValidationMessages) {
  return z.object({
    fullName: z.string().trim().min(1, messages.nameRequired).max(120, messages.nameTooLong),
    username: z.string().trim().min(3, messages.usernameTooShort).max(60, messages.usernameTooLong),
    email: z.string().trim().max(254, messages.emailTooLong ?? messages.emailInvalid).email(messages.emailInvalid),
    phone: z.string().trim().max(20, messages.phoneTooLong).refine((value) => { const digits = value.replace(/\D/g, ''); return digits.length >= 8 && digits.length <= 15; }, messages.phoneInvalid),
    passwordSetup: z.enum(['auto', 'manual']),
    manualPassword: z.string().max(128, messages.passwordTooLong ?? 'Initial password must be 128 characters or fewer.').optional(),
    branchId: z.string().trim().min(1, messages.branchRequired),
    initialStatus: z.enum(ADMIN_STAFF_DIRECTORY_INITIAL_STATUS_OPTIONS),
    staffCode: z.string().trim().max(32).optional(),
    roleLabel: z.string().trim().max(40).optional(),
    baseSalaryMinor: z.string().trim().refine((v) => !v || /^\d{1,18}$/.test(v), messages.salaryMinorInvalid ?? 'Enter digits only (up to 18 digits).').optional(),
    currency: z.string().trim().refine((v) => !v || /^[A-Z]{3}$/.test(v), messages.currencyInvalid ?? 'Use a 3-letter uppercase ISO-4217 currency code.').optional(),
    bankName: z.string().trim().max(80).optional(),
    accountNoMasked: z.string().trim().max(32).refine((v) => !v || /^(?:[X*]{2,28}[A-Za-z0-9]{2,6}|[A-Za-z0-9]{1,4})$/.test(v), messages.accountMaskedInvalid ?? 'Enter a masked account number (e.g. XXXX1234).').optional(),
    ifsc: z.string().trim().max(11).refine((v) => !v || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), messages.ifscInvalid ?? 'Enter a valid 11-character IFSC code (e.g. HDFC0001234).').optional(),
    upiId: z.string().trim().max(100).refine((v) => !v || /^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,32}$/.test(v), 'Enter a valid UPI ID (e.g. name@bank).').optional(),
  }).superRefine((val, ctx) => {
    if (val.passwordSetup === 'manual' && (!val.manualPassword || val.manualPassword.trim().length < 12)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['manualPassword'],
        message: messages.passwordInvalid ?? 'Enter an initial password with at least 12 characters.',
      });
    }
    const hasUpi = Boolean(val.upiId && val.upiId.trim().length > 0);
    const hasBank = Boolean(val.bankName?.trim() && val.accountNoMasked?.trim() && val.ifsc?.trim());
    if (!hasUpi && !hasBank) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['upiId'],
        message: 'Provide either a UPI ID or complete Bank Details (Bank Name, Masked Account No., and IFSC).',
      });
    }
  });
}

export const AdminStaffDirectoryCreateManagerSchema = createAdminStaffDirectoryCreateManagerSchema({
  nameRequired: 'Enter the manager name.',
  nameTooLong: 'Name must be 120 characters or fewer.',
  usernameTooShort: 'Username must contain at least 3 characters.',
  usernameTooLong: 'Username must be 60 characters or fewer.',
  emailInvalid: 'Enter a valid email address.',
  phoneInvalid: 'Enter a valid phone number.',
  phoneTooLong: 'Phone number is too long.',
  branchRequired: 'Select a branch.',
});

export type AdminStaffDirectoryCreateManagerFormValues = z.infer<typeof AdminStaffDirectoryCreateManagerSchema>;

export function createAdminStaffDirectoryResetPasswordSchema(passwordInvalid: string) {
  return z
    .object({
      mode: z.enum(['auto', 'manual']),
      password: z.string().max(128).optional(),
      requirePasswordChange: z.boolean(),
    })
    .superRefine((val, ctx) => {
      if (val.mode === 'manual' && (!val.password || val.password.trim().length < 12)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: passwordInvalid,
        });
      }
    });
}

export type AdminStaffDirectoryResetPasswordFormValues = z.infer<
  ReturnType<typeof createAdminStaffDirectoryResetPasswordSchema>
>;


// Canonical feature types live beside the Zod schemas that validate their API/form boundaries.

export type AdminStaffDirectoryTab = 'all' | 'staff' | 'add' | 'active' | 'suspended' | 'deactivated' | 'sessions' | 'history' | 'activity';
export type AdminStaffDirectoryManagerStatus = (typeof ADMIN_STAFF_DIRECTORY_MANAGER_STATUS_OPTIONS)[number];
export interface AdminStaffDirectoryBankDetails {
  accountNoMasked?: string;
  ifsc?: string;
  bankName?: string;
  upiId?: string;
}
export interface AdminStaffDirectoryManager {
  id: string; branchId?: string; staffCode?: string | null; name: string; username: string; email: string; phone: string; branch: string; status: AdminStaffDirectoryManagerStatus; lastActive: string; role?: string; baseSalaryMinor?: string; currency?: string; photoUrl?: string | null; bankDetails?: AdminStaffDirectoryBankDetails | null;
}
