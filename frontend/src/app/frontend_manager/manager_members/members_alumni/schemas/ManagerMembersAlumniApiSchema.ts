import { z } from 'zod';

export const ManagerMembersAlumniRecordItemSchema = z.object({
  id: z.string(),
  name: z.string().optional().default('Alumni'),
  phone: z.string().optional().default(''),
  leftDate: z.string().optional().default(''),
  duration: z.string().optional().default(''),
  exam: z.string().optional().default(''),
  designation: z.string().optional(),
  testimonial: z.string().optional(),
  currentStatus: z.string().optional().default('Alumni'),
}).passthrough();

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
  status: z.string().optional(),
}).passthrough();

export const ManagerMembersAlumniMembersListSchema = z.union([
  z.array(ManagerMembersAlumniMemberOptionSchema),
  z.object({ items: z.array(ManagerMembersAlumniMemberOptionSchema) }).passthrough(),
]);

export const ManagerMembersAlumniCreateResponseSchema = z.object({
  id: z.string().optional(),
}).passthrough();
