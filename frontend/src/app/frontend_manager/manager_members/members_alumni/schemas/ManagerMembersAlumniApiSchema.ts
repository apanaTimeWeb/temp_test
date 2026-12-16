import type { MembersAlumniDepositStatus } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { z } from 'zod';

function normalizeCurrentStatus(raw: string | null | undefined): string {
  const key = (raw ?? '').trim().toUpperCase().replace(/\s+/g, '_');
  if (key === 'CLEARED_EXAM') return 'Cleared Exam';
  if (key === 'EMPLOYED') return 'Employed';
  if (key === 'HIGHER_STUDIES') return 'Higher Studies';
  if (key === 'OTHER') return 'Other';
  return raw?.trim() || 'Alumni';
}

function normalizeDepositStatus(raw: string | null | undefined): MembersAlumniDepositStatus {
  const key = (raw ?? '').trim().toUpperCase().replace(/\s+/g, '_');
  if (key === 'HELD') return 'Held';
  if (key === 'REFUNDED') return 'Refunded';
  if (key === 'SETTLED') return 'Settled';
  return 'No Deposit';
}

const RawAlumniRecordItemSchema = z.object({
  id: z.string(),
  memberId: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  leftDate: z.string().nullable().optional(),
  duration: z.string().nullable().optional(),
  exam: z.string().nullable().optional(),
  designation: z.string().nullable().optional(),
  testimonial: z.string().nullable().optional(),
  currentStatus: z.string().nullable().optional(),
  depositSettlementStatus: z.string().nullable().optional(),
  depositAmount: z.coerce.number().nullable().optional(),
  depositAmountMinor: z.coerce.number().nullable().optional(),
}).passthrough();

export const ManagerMembersAlumniRecordItemSchema = RawAlumniRecordItemSchema.transform((row) => ({
  ...row,
  id: row.id,
  memberId: row.memberId ?? undefined,
  name: row.name?.trim() || 'Alumni',
  phone: row.phone ?? '',
  leftDate: row.leftDate ?? '',
  duration: row.duration ?? '',
  exam: row.exam ?? '',
  designation: row.designation ?? undefined,
  testimonial: row.testimonial ?? undefined,
  currentStatus: normalizeCurrentStatus(row.currentStatus),
  depositSettlementStatus: normalizeDepositStatus(row.depositSettlementStatus),
  depositAmount:
    typeof row.depositAmount === 'number' && Number.isFinite(row.depositAmount)
      ? row.depositAmount
      : typeof row.depositAmountMinor === 'number' && Number.isFinite(row.depositAmountMinor) && row.depositAmountMinor > 0
        ? Math.round(row.depositAmountMinor / 100)
        : undefined,
}));

export const ManagerMembersAlumniRecordsListSchema = z.union([
  z.array(ManagerMembersAlumniRecordItemSchema),
  z.object({ items: z.array(ManagerMembersAlumniRecordItemSchema) }).passthrough(),
]);

export const ManagerMembersAlumniMemberOptionSchema = z.object({
  id: z.string().optional(),
  memberCode: z.string().optional(),
  name: z.string().optional(),
  phone: z.string().optional(),
  department: z.string().optional().nullable(),
  seat: z.string().optional().nullable(),
  securityDeposit: z.coerce.number().optional().nullable(),
  status: z.string().optional(),
}).passthrough();

export const ManagerMembersAlumniMembersListSchema = z.union([
  z.array(ManagerMembersAlumniMemberOptionSchema),
  z.object({ items: z.array(ManagerMembersAlumniMemberOptionSchema) }).passthrough(),
]);

export const ManagerMembersAlumniCreateResponseSchema = z.object({
  id: z.string().optional(),
}).passthrough();
