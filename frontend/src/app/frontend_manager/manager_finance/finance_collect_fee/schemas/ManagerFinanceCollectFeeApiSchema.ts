import { z } from 'zod';

export const ManagerFinanceCollectFeeStudentLookupItemSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  memberId: z.union([z.string(), z.number()]).optional(),
  name: z.string().optional(),
  fullName: z.string().optional(),
  studentName: z.string().optional(),
  smartId: z.string().optional(),
  phone: z.string().optional(),
  status: z.string().optional(),
  dueAmountMinor: z.number().optional(),
  dueAmount: z.number().optional(),
  plan: z.string().optional(),
  planName: z.string().optional(),
  shift: z.string().optional(),
  shiftName: z.string().optional(),
  seat: z.string().optional(),
  seatNumber: z.string().optional(),
  validUpto: z.string().optional(),
}).passthrough();

export const ManagerFinanceCollectFeeLookupResponseSchema = z.union([
  z.array(ManagerFinanceCollectFeeStudentLookupItemSchema),
  z.object({ data: z.array(ManagerFinanceCollectFeeStudentLookupItemSchema) }).passthrough(),
]);

export const ManagerFinanceCollectFeeSubmitResponseSchema = z.object({
  id: z.string().optional(),
  receiptNumber: z.string().optional(),
}).passthrough();
