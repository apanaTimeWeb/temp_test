// RESPONSIBILITY: Request DTO and canonical Zod schema for updating a branch (Rule 3 & Rule 116).
// FLOW: SuperadminBranchesOverviewBranchUpdateService -> SuperadminBranchesOverviewBranchUpdateRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';
import {
  isValidBranchWeeklyHolidays,
  isValidBranchWorkingHours,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-schedule.utils.js';

const emptyStringToNull = (val: unknown): unknown =>
  typeof val === 'string' && val.trim() === '' ? null : val;

export const BranchUpdateRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    state: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.INDIAN_STATES_AND_UTS).optional(),
    address: z.preprocess(emptyStringToNull, z.string().trim().max(300).nullable().optional()),
    pinCode: z.preprocess(emptyStringToNull, z.string().trim().max(20).nullable().optional()),
    postalCode: z.preprocess(emptyStringToNull, z.string().trim().max(20).nullable().optional()),
    phone: z.preprocess(emptyStringToNull, z.string().trim().max(24).nullable().optional()),
    email: z.preprocess(emptyStringToNull, z.string().trim().email().max(254).nullable().optional()),
    capacity: z.number().int().min(1).max(10000).optional(),
    shifts: z.number().int().min(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MIN_SHIFTS).max(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MAX_SHIFTS).optional(),
    workingHours: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .refine(
        isValidBranchWorkingHours,
        'workingHours must be 24x7 or a valid time range (e.g. "06:00 AM - 10:00 PM" or "06:00 - 22:00")',
      )
      .optional(),
    weeklyHolidays: z
      .string()
      .trim()
      .max(80)
      .refine(
        isValidBranchWeeklyHolidays,
        'weeklyHolidays must be "None" or 1–6 unique weekday names (e.g. "Sunday" or "Saturday, Sunday")',
      )
      .optional(),
    allowedModules: z.union([z.record(z.string(), z.boolean()), z.array(z.string().trim().min(1))]).optional(),
    expectedRevision: z.number().int().min(0).optional(),
  })
  .strict();

export type BranchUpdateRequestPayload = z.infer<typeof BranchUpdateRequestSchema>;

export class SuperadminBranchesOverviewBranchUpdateRequestDto {
  @ApiPropertyOptional()
  declare name?: string;
  @ApiPropertyOptional()
  declare city?: string;
  @ApiPropertyOptional()
  declare state?: string;
  @ApiPropertyOptional({ nullable: true })
  declare address?: string | null;
  @ApiPropertyOptional({ nullable: true })
  declare pinCode?: string | null;
  @ApiPropertyOptional({ nullable: true })
  declare postalCode?: string | null;
  @ApiPropertyOptional({ nullable: true })
  declare phone?: string | null;
  @ApiPropertyOptional({ nullable: true })
  declare email?: string | null;
  @ApiPropertyOptional()
  declare capacity?: number;
  @ApiPropertyOptional()
  declare shifts?: number;
  @ApiPropertyOptional()
  declare workingHours?: string;
  @ApiPropertyOptional()
  declare weeklyHolidays?: string;
  @ApiPropertyOptional()
  declare allowedModules?: Record<string, boolean> | string[];
  @ApiPropertyOptional({ description: 'Optional optimistic concurrency revision.' })
  declare expectedRevision?: number;
}
