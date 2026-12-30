// RESPONSIBILITY: Request DTO and Zod schema for creating a library branch (Rule 3 & Rule 116).
// FLOW: SuperadminBranchesOverviewBranchCreateService -> SuperadminBranchesOverviewBranchCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';
import {
  isValidBranchWeeklyHolidays,
  isValidBranchWorkingHours,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-schedule.utils.js';

import type { BranchOperatingStatus } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export const BranchCreateRequestSchema = z
  .object({
    name: z.string().trim().min(3).max(100),
    code: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim().toUpperCase() : v),
      z.string().min(2).max(12).regex(/^[A-Z0-9_-]+$/).optional(),
    ),
    libraryId: z.string().uuid(),
    city: z.string().trim().min(2).max(80),
    state: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.INDIAN_STATES_AND_UTS).optional(),
    address: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim() : v),
      z.string().min(5).max(300).optional(),
    ),
    phone: z.string().trim().min(7).max(24).optional(),
    email: z.string().trim().email().max(254).optional(),
    capacity: z.number().int().min(1).max(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MAX_CAPACITY_SEATS).nullable().optional(),
    shifts: z.number().int().min(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MIN_SHIFTS).max(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MAX_SHIFTS).default(2),
    managerName: z.string().trim().min(2).max(120).optional(),
    managerPhone: z.string().trim().min(7).max(24).optional(),
    managerEmail: z.string().trim().email().max(254).optional(),
    openingDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'openingDate must be YYYY-MM-DD')
      .refine((v) => {
        if (v.startsWith('0000-')) return false;
        const d = new Date(`${v}T00:00:00.000Z`);
        return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
      }, 'openingDate must be a valid calendar date'),
    workingHours: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .refine(
        isValidBranchWorkingHours,
        'workingHours must be 24x7 or a valid time range (e.g. "06:00 AM - 10:00 PM" or "06:00 - 22:00")',
      ),
    weeklyHolidays: z
      .string()
      .trim()
      .max(80)
      .refine(
        isValidBranchWeeklyHolidays,
        'weeklyHolidays must be "None" or 1–6 unique weekday names (e.g. "Sunday" or "Saturday, Sunday")',
      )
      .optional(),
    status: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.STATUSES).default('active'),
    allowedModules: z.array(z.string().trim().min(1)).default(['catalog', 'circulation', 'seats', 'fees']),
  })
  .strict();

export class SuperadminBranchesOverviewBranchCreateRequestDto {
  @ApiProperty()
  declare name: string;
  @ApiPropertyOptional({ description: 'Optional branch code; auto-generated uniquely by backend when omitted.' })
  declare code?: string;
  @ApiProperty()
  declare libraryId: string;
  @ApiProperty()
  declare city: string;
  @ApiPropertyOptional()
  declare state?: string;
  @ApiPropertyOptional({ description: 'Optional branch street address / premises description.' })
  declare address?: string;
  @ApiPropertyOptional({ description: 'Branch help desk phone number.' })
  declare phone?: string;
  @ApiPropertyOptional({ description: 'Branch help desk email address.' })
  declare email?: string;
  @ApiPropertyOptional({ description: 'Optional metadata capacity; seat/locker enforcement uses the parent library SaaS plan.' })
  declare capacity?: number | null;
  @ApiProperty()
  declare shifts: number;
  @ApiPropertyOptional({ description: 'Legacy optional field; managers are assigned by Library Admin.' })
  declare managerName?: string;
  @ApiPropertyOptional({ description: 'Legacy optional field; prefer phone.' })
  declare managerPhone?: string;
  @ApiPropertyOptional({ description: 'Legacy optional field; prefer email.' })
  declare managerEmail?: string;
  @ApiProperty()
  declare openingDate: string;
  @ApiProperty()
  declare workingHours: string;
  @ApiPropertyOptional()
  declare weeklyHolidays?: string;
  @ApiProperty()
  declare status: BranchOperatingStatus;
  @ApiProperty()
  declare allowedModules: readonly string[];
}
