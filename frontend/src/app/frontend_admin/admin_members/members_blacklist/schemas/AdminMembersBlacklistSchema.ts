import { z } from 'zod';
export const AdminBlacklistApiRecordSchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().nullish(),
  fullName: z.string().nullish(),
  studentName: z.string().nullish(),
  phone: z.string().nullish(),
  reason: z.string().nullish(),
  blacklistedBy: z.string().nullish(),
  blacklistedOn: z.string().nullish(),
  date: z.string().nullish(),
  previousSeat: z.string().nullish(),
}).passthrough();
export const AdminBlacklistApiResponseSchema = z.array(AdminBlacklistApiRecordSchema);
export type AdminBlacklistValidationKey = 'VALIDATION_NAME_REQUIRED' | 'VALIDATION_PHONE_REQUIRED' | 'VALIDATION_PHONE_FORMAT' | 'VALIDATION_REASON_REQUIRED';
export type AdminBlacklistTranslate = (key: AdminBlacklistValidationKey) => string;

const ADMIN_BLACKLIST_VALIDATION_ENGLISH: Record<AdminBlacklistValidationKey, string> = {
  VALIDATION_NAME_REQUIRED: 'Student name is required.',
  VALIDATION_PHONE_REQUIRED: 'Enter a valid phone number.',
  VALIDATION_PHONE_FORMAT: 'Enter a phone number with 10–15 digits.',
  VALIDATION_REASON_REQUIRED: 'Reason is required.',
};

const BLACKLIST_OPTIONAL_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BLACKLIST_OPTIONAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function createAdminBlacklistFormSchema(t: AdminBlacklistTranslate) {
  return z.object({
    name: z.string().trim().min(1, t('VALIDATION_NAME_REQUIRED')),
    phone: z.string().trim().min(10, t('VALIDATION_PHONE_REQUIRED')).refine((value) => {
      const digits = value.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    }, t('VALIDATION_PHONE_FORMAT')),
    memberId: z.string().trim().refine((v) => !v || BLACKLIST_OPTIONAL_UUID_RE.test(v), 'Enter a valid member UUID.').optional(),
    reason: z.string().trim().min(1, t('VALIDATION_REASON_REQUIRED')),
    previousSeat: z.string().trim(),
    category: z.enum([
      'THEFT_STOLEN_PROPERTY',
      'INDISCIPLINE_MISCONDUCT',
      'PHYSICAL_ALTERCATION',
      'PROPERTY_VANDALISM',
      'UNAUTHORIZED_OCCUPANCY',
      'FEE_DEFAULT_FRAUD',
      'OTHER',
    ]).optional(),
    banScope: z.enum(['NETWORK_WIDE', 'BRANCH_SPECIFIC']).optional(),
    banDuration: z.enum([
      'PERMANENT',
      'TEMPORARY_30_DAYS',
      'TEMPORARY_90_DAYS',
      'TEMPORARY_180_DAYS',
      'TEMPORARY_1_YEAR',
    ]).optional(),
    banValidUntil: z.string().trim().refine((v) => !v || BLACKLIST_OPTIONAL_DATE_RE.test(v), 'Use YYYY-MM-DD date format.').optional(),
    revokeSeat: z.boolean().optional(),
    revokeLocker: z.boolean().optional(),
    blockBiometric: z.boolean().optional(),
    confiscateDeposit: z.boolean().optional(),
    incidentDate: z.string().trim().refine((v) => !v || BLACKLIST_OPTIONAL_DATE_RE.test(v), 'Use YYYY-MM-DD date format.').optional(),
    incidentLocation: z.string().optional(),
    firRefNo: z.string().optional(),
    incidentNotes: z.string().optional(),
    branch: z.string().optional(),
  }).superRefine((val, ctx) => {
    if (val.banValidUntil && val.incidentDate && val.banValidUntil < val.incidentDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['banValidUntil'],
        message: 'Ban expiry date cannot be earlier than incident date.',
      });
    }
  });
}
export const AdminBlacklistFormSchema = createAdminBlacklistFormSchema((key) => ADMIN_BLACKLIST_VALIDATION_ENGLISH[key]);
export type AdminBlacklistFormSchemaType = z.infer<typeof AdminBlacklistFormSchema>;
