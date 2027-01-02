import { MANAGER_STUDENT_STATUSES } from '@/app/frontend_manager/manager_members/members_id_card_generator/constants/ManagerMembersIdCardGeneratorConstants';
import { z } from 'zod';

export const ManagerStudentSchema = z.object({
  id: z.string().min(1),
  smartId: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().optional().default(''),
  shift: z.string().optional().default(''),
  seat: z.string().optional().default(''),
  status: z.enum(MANAGER_STUDENT_STATUSES),
  plan: z.string().optional().default(''),
  dueMinor: z.number().int().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/).refine((code) => { try { new Intl.NumberFormat('en', { style: 'currency', currency: code }); return true; } catch { return false; } }, 'invalid_currency_code'),
  joined: z.string().min(1),
  locker: z.string().optional(),
  expiryDate: z.string().optional(),
  branch: z.string().optional(),
  brandName: z.string().optional(),
  qrPayload: z.string().optional(),
  cardStatus: z.string().optional(),
  college: z.string().optional(),
  wifiSsid: z.string().optional(),
  wifiPassword: z.string().optional(),
  wifiConfigured: z.boolean().optional(),
  helpdeskPhone: z.string().optional(),
  emergencyPhone: z.string().optional(),
  cardId: z.string().optional(),
  cardNumber: z.string().optional(),
  printCount: z.number().int().nonnegative().optional(),
  photoUrl: z.string().min(1).nullable().optional(),
  avatar: z.string().refine((val) => /^https?:\/\//i.test(val) || /^\/api\/v1\/manager\/members\/new-admission\/[0-9a-f-]+\/photo$/i.test(val), 'invalid_avatar_url').optional(),
});

export const ManagerMembersIdCardGeneratorListResponseSchema = z.array(ManagerStudentSchema);
export const ManagerStudentDetailResponseSchema = ManagerStudentSchema;

