import type { AdminMembersStatus } from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import type { AdminMembersRenewalUnit } from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryComponentTypes';
import { z } from 'zod';


/** Client-side validation contract for the visible member creation form only. */
export const AdminMembersCreateSchema = z.object({
  name: z.string().trim().min(2, 'VALIDATION.MEMBER_NAME_TOO_SHORT').max(120, 'VALIDATION.MEMBER_NAME_TOO_LONG'),
  email: z.string().trim().email('VALIDATION.MEMBER_EMAIL_INVALID').max(254, 'VALIDATION.MEMBER_EMAIL_TOO_LONG'),
  phone: z
    .string()
    .trim()
    .min(7, 'VALIDATION.MEMBER_PHONE_TOO_SHORT')
    .max(32, 'VALIDATION.MEMBER_PHONE_TOO_LONG')
    .refine(
      (value) => {
        const digits = value.replace(/\D/g, '');
        return digits.length >= 8 && digits.length <= 15 && /^[+()\d.\s-]+$/.test(value);
      },
      'VALIDATION.MEMBER_PHONE_TOO_SHORT',
    ),
  plan: z.string().trim().min(1, 'VALIDATION.MEMBER_PLAN_REQUIRED').max(120, 'VALIDATION.MEMBER_PLAN_TOO_LONG'),
  branch: z.string().trim().max(100).optional(),
  shift: z.string().trim().max(100).optional(),
  seat: z.string().trim().max(50).optional(),
  locker: z.string().trim().max(50).optional(),
  category: z.string().trim().max(64).optional(),
  department: z.string().trim().max(80).optional(),
});

export type AdminMembersCreateFormValues = z.infer<typeof AdminMembersCreateSchema>;

// Canonical member domain types co-located with the client schema for standalone module portability.
export type AdminMembersDirectoryTab = 'all' | 'add' | 'categories' | 'departments' | 'plans' | 'renewal' | 'active' | 'expired' | 'suspended' | 'blocked' | 'import' | 'export' | 'documents';
export type AdminMembersDetailTab = 'profile' | 'membership' | 'renewalHistory' | 'paymentHistory' | 'lostHistory' | 'activityHistory' | 'documents' | 'attendance';

export interface AdminMembersDocumentItem {
  id?: string;
  type: string;
  number?: string;
  fileName?: string;
  fileUrl?: string;
  date?: string;
  note?: string;
}

export interface AdminMembersMember {
  id: string;
  memberCode?: string;
  name: string;
  email: string;
  phone: string;
  plan: string;
  category?: string;
  department?: string;
  status: AdminMembersStatus;
  expiryDate: string;
  branchId?: string;
  branch?: string;
  shift?: string;
  seat?: string;
  seatId?: string | null;
  locker?: string;
  lockerId?: string | null;
  joinDate?: string;
  feeStatus?: 'Paid' | 'Due';
  totalPaidMinor?: number;
  dueFeeMinor?: number;
  currencyCode?: string;
  consecutiveAbsent?: number;
  photoUrl?: string | null;
  documents?: AdminMembersDocumentItem[];
}

/** Demo-only mutable records used by the Members secondary management views. */
export interface AdminMembersCategory {
  name: string;
  members: number;
  color: string;
}

export interface AdminMembersDepartment {
  name: string;
  head: string;
  members: number;
}

export interface AdminMembersRenewal {
  memberId?: string;
  member: string;
  plan: string;
  expiresIn: { value: number; unit: AdminMembersRenewalUnit };
  reminderRecorded: boolean;
}

export type AdminMembersDemoMutationResult = 'created' | 'invalid' | 'duplicate' | 'blocked';
