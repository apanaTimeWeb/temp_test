import { z } from 'zod';

export const ManagerMembersNewAdmissionAdmissionSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required (at least 2 characters)').max(120, 'Full name must be at most 120 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Mobile number is required')
    .regex(/^[6-9]\d{9}$/, 'Must be a valid 10-digit mobile number starting with 6-9'),
  email: z.string().trim().max(254, 'Email must be at most 254 characters').email('Valid email required').optional().or(z.literal('')),
  gender: z.string().min(1, 'Please select a gender').max(24),
  dob: z
    .string()
    .optional()
    .refine((val) => !val || new Date(val) <= new Date(), {
      message: 'Date of birth cannot be in the future',
    })
    .or(z.literal('')),
  address: z.string().max(255).optional(),
  parentName: z.string().max(120).optional(),
  parentPhone: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: 'Parent phone must be a valid 10-digit mobile number starting with 6-9',
    })
    .optional()
    .or(z.literal('')),
  college: z.string().max(80).optional(),
  preparationFor: z.string().max(64).optional(),
  avatar: z.string().optional(),
  photoUrl: z.string().optional(),
  branch: z.string().optional(),
  bloodGroup: z.string().max(16).optional(),
  medicalIssues: z.string().max(500).optional(),
  disability: z.string().max(255).optional(),
  floor: z.string().optional(),
  shift: z.string().min(1, 'Select a shift'),
  seat: z.string().min(1, 'Select a seat'),
  locker: z.string().optional(),
  plan: z.string().optional(),
  durationDays: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || !val.trim()) return true;
      if (!/^\d+$/.test(val.trim())) return false;
      const n = Number(val.trim());
      return Number.isSafeInteger(n) && n >= 1 && n <= 730;
    }, {
      message: 'Duration days must be a whole number between 1 and 730',
    })
    .or(z.literal('')),
  registrationFee: z.string().optional(),
  waiveRegistrationFee: z.boolean().optional(),
  securityDeposit: z.string().optional(),
  couponCode: z.string().max(40).optional(),
  manualDiscount: z
    .string()
    .optional()
    .refine((val) => {
      if (!val) return true;
      const num = Number(val);
      return !isNaN(num) && num >= 0;
    }, {
      message: 'Discount cannot be negative',
    })
    .or(z.literal('')),
  amountPaid: z
    .string()
    .trim()
    .min(1, 'Amount paid is required')
    .refine((val) => {
      const num = Number(val);
      return Number.isFinite(num) && num >= 0;
    }, {
      message: 'Amount paid cannot be negative',
    }),
  paymentMode: z.string().min(1, 'Payment mode is required'),
  remarks: z.string().max(255).optional(),
  referredBy: z.string().max(120).optional(),
  paymentType: z.enum(['full', 'partial']).optional(),
  promiseDueDate: z.string().optional(),
  promiseRemarks: z.string().max(255).optional(),
  documents: z.array(z.object({
    id: z.string(),
    type: z.string(),
    number: z.string().optional(),
    fileName: z.string(),
    status: z.enum(['Verified', 'Pending', 'Rejected']).default('Pending'),
    uploadDate: z.string(),
  }).superRefine((doc, ctx) => {
    if (doc.type === 'Aadhaar Card' && doc.number && doc.number.trim().length > 0) {
      const digits = doc.number.replace(/\s+/g, '');
      if (!/^\d{12}$/.test(digits)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['number'],
          message: 'Aadhaar number must be exactly 12 digits',
        });
      }
    }
  })).optional(),
});

export type ManagerMembersNewAdmissionAdmissionFormValues = z.infer<typeof ManagerMembersNewAdmissionAdmissionSchema>;
