import { z } from 'zod';

export interface AdminCommunicationValidationMessages {
  complaintTitleRequired: string;
  complaintDescriptionRequired: string;
  complaintPhoneInvalid?: string;
}

const DEFAULT_MESSAGES: AdminCommunicationValidationMessages = {
  complaintTitleRequired: 'Enter a complaint title.',
  complaintDescriptionRequired: 'Describe the complaint.',
  complaintPhoneInvalid: 'Enter a valid phone number (7 to 15 digits).',
};

const OPTIONAL_PHONE_REGEX = /^[0-9+\-\s()]{7,32}$/;

/** Client-side guard for complaint entry including optional branch/priority/metadata fields. */
export function createAdminCommunicationComplaintSchema(messages: AdminCommunicationValidationMessages) {
  return z.object({
    branchId: z.string().optional(),
    student: z.string().max(120),
    anonymous: z.boolean(),
    title: z.string().trim().min(1, messages.complaintTitleRequired).max(160),
    description: z.string().trim().min(1, messages.complaintDescriptionRequired).max(4000),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    category: z.string().trim().max(64).optional(),
    seatNumber: z.string().trim().max(40).optional(),
    studentPhone: z
      .string()
      .trim()
      .max(32)
      .refine((v) => !v || (OPTIONAL_PHONE_REGEX.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15), {
        message: messages.complaintPhoneInvalid ?? DEFAULT_MESSAGES.complaintPhoneInvalid!,
      })
      .optional(),
  });
}
export const AdminCommunicationComplaintSchema = createAdminCommunicationComplaintSchema(DEFAULT_MESSAGES);
export type AdminCommunicationComplaintFormValues = z.infer<typeof AdminCommunicationComplaintSchema>;

/** Accepts valid ISO date-only values or parseable instants; rejects rollover calendar dates. */
export function isAdminCommunicationValidDate(value: string): boolean {
  const datePrefix = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(value);
  if (datePrefix) {
    const year = Number(datePrefix[1]); const month = Number(datePrefix[2]); const day = Number(datePrefix[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return false;
  }
  return Number.isFinite(Date.parse(value));
}

export const AdminCommunicationComplaintApiSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  branchId: z.string().optional(),
  branchName: z.string().nullable().optional(),
  anonymous: z.boolean().optional(),
  subject: z.string(),
  description: z.string(),
  status: z.string().trim().min(1).max(40),
  priority: z.string().optional(),
  category: z.string().nullable().optional(),
  isEscalatedToHq: z.boolean().optional(),
  seatNumber: z.string().nullable().optional(),
  studentName: z.string().nullable().optional(),
  studentPhone: z.string().nullable().optional(),
  resolvedBy: z.string().nullable().optional(),
  resolvedDate: z.string().nullable().optional(),
  resolvedNote: z.string().nullable().optional(),
  createdAt: z.string().trim().min(1).max(64).refine((value) => isAdminCommunicationValidDate(value), 'Expected a valid creation date'),
});

export const AdminCommunicationComplaintListSchema = z.array(AdminCommunicationComplaintApiSchema);

export type AdminCommunicationComplaintApiRecord = z.infer<typeof AdminCommunicationComplaintApiSchema>;
