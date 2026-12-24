// RESPONSIBILITY: Create/transition DTOs and bounded Zod schemas for support-tickets commands.
// FLOW: CommandController -> Service -> SuperadminSupportTicketCreate/Transition schemas & DTOs

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { z } from 'zod';

import {
  SUPERADMIN_SUPPORT_TICKETS_LIMITS,
  SUPERADMIN_SUPPORT_TICKET_PRIORITIES,
  SUPERADMIN_SUPPORT_TICKET_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';

export const SuperadminSupportTicketCreateSchema = z.object({
  libraryId: z.string().trim().min(1).max(120),
  tenantName: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80).default('Technical issue'),
  priority: z.enum(SUPERADMIN_SUPPORT_TICKET_PRIORITIES).default('Medium'),
  subject: z
    .string()
    .trim()
    .min(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MIN_SUBJECT_LENGTH)
    .max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SUBJECT_LENGTH),
  desc: z.string().trim().max(5000).optional(),
  contact: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(24).optional(),
  email: z.string().trim().max(254).optional(),
  messages: z.array(z.record(z.string(), z.unknown())).max(200).optional(),
});

export const SuperadminSupportTicketTransitionSchema = z.object({
  status: z.enum(SUPERADMIN_SUPPORT_TICKET_STATUSES),
  priority: z.enum(SUPERADMIN_SUPPORT_TICKET_PRIORITIES).optional(),
  assignedTo: z.string().trim().max(120).optional(),
  escalatedTo: z.string().trim().max(120).optional(),
  escalation: z.record(z.string(), z.unknown()).optional(),
  resolutionNotes: z.string().trim().max(4000).optional(),
  resolution: z.record(z.string(), z.unknown()).optional(),
  internalNotes: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
  attachmentsList: z.array(z.record(z.string(), z.unknown())).max(50).optional(),
  timeLimitedAccess: z.record(z.string(), z.unknown()).optional(),
  messages: z.array(z.record(z.string(), z.unknown())).max(200).optional(),
  replies: z.number().int().min(0).optional(),
  hasAttachment: z.boolean().optional(),
});

export class SuperadminSupportTicketCreateDto {
  @ApiProperty({ maxLength: 120 }) @IsString() @MinLength(1) @MaxLength(120) declare libraryId: string;
  @ApiProperty({ maxLength: 160 }) @IsString() @MinLength(1) @MaxLength(160) declare tenantName: string;
  @ApiPropertyOptional({ default: 'Technical issue', maxLength: 80 }) @IsOptional() @IsString() @MinLength(1) @MaxLength(80) category?: string;
  @ApiPropertyOptional({ enum: SUPERADMIN_SUPPORT_TICKET_PRIORITIES, default: 'Medium' }) @IsOptional() @IsIn(SUPERADMIN_SUPPORT_TICKET_PRIORITIES) priority?: (typeof SUPERADMIN_SUPPORT_TICKET_PRIORITIES)[number];
  @ApiProperty({ minLength: SUPERADMIN_SUPPORT_TICKETS_LIMITS.MIN_SUBJECT_LENGTH, maxLength: SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SUBJECT_LENGTH })
  @IsString() @MinLength(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MIN_SUBJECT_LENGTH) @MaxLength(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SUBJECT_LENGTH) declare subject: string;
  @ApiPropertyOptional({ maxLength: 5000 }) @IsOptional() @IsString() @MaxLength(5000) desc?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) contact?: string;
  @ApiPropertyOptional({ maxLength: 24 }) @IsOptional() @IsString() @MaxLength(24) phone?: string;
  @ApiPropertyOptional({ maxLength: 254 }) @IsOptional() @IsString() @MaxLength(254) email?: string;
  @ApiPropertyOptional({ type: [Object], maxItems: 200 }) @IsOptional() @IsArray() @ArrayMaxSize(200) messages?: Array<Record<string, unknown>>;
}

export class SuperadminSupportTicketTransitionDto {
  @ApiProperty({ enum: SUPERADMIN_SUPPORT_TICKET_STATUSES }) @IsIn(SUPERADMIN_SUPPORT_TICKET_STATUSES) declare status: (typeof SUPERADMIN_SUPPORT_TICKET_STATUSES)[number];
  @ApiPropertyOptional({ enum: SUPERADMIN_SUPPORT_TICKET_PRIORITIES }) @IsOptional() @IsIn(SUPERADMIN_SUPPORT_TICKET_PRIORITIES) priority?: (typeof SUPERADMIN_SUPPORT_TICKET_PRIORITIES)[number];
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) assignedTo?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) escalatedTo?: string;
  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject() escalation?: Record<string, unknown>;
  @ApiPropertyOptional({ maxLength: 4000 }) @IsOptional() @IsString() @MaxLength(4000) resolutionNotes?: string;
  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject() resolution?: Record<string, unknown>;
  @ApiPropertyOptional({ type: [Object], maxItems: 100 }) @IsOptional() @IsArray() @ArrayMaxSize(100) internalNotes?: Array<Record<string, unknown>>;
  @ApiPropertyOptional({ type: [Object], maxItems: 50 }) @IsOptional() @IsArray() @ArrayMaxSize(50) attachmentsList?: Array<Record<string, unknown>>;
  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject() timeLimitedAccess?: Record<string, unknown>;
  @ApiPropertyOptional({ type: [Object], maxItems: 200 }) @IsOptional() @IsArray() @ArrayMaxSize(200) messages?: Array<Record<string, unknown>>;
  @ApiPropertyOptional({ minimum: 0 }) @IsOptional() @IsInt() @Min(0) replies?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() hasAttachment?: boolean;
}

export const SuperadminSupportTicketGrantLeaseSchema = z.object({
  granteeUserId: z.string().trim().uuid(),
  durationMinutes: z.coerce.number().int().min(5).max(1440),
  scope: z.enum(['Read-Only Diagnostics', 'Full Troubleshooting Mutation']),
  justification: z.string().trim().min(5).max(2000),
}).strict();

export class SuperadminSupportTicketGrantLeaseDto {
  @ApiProperty({ format: 'uuid' }) @IsString() @MinLength(36) @MaxLength(36) declare granteeUserId: string;
  @ApiProperty({ minimum: 5, maximum: 1440 }) @IsInt() @Min(5) declare durationMinutes: number;
  @ApiProperty({ enum: ['Read-Only Diagnostics', 'Full Troubleshooting Mutation'] })
  @IsIn(['Read-Only Diagnostics', 'Full Troubleshooting Mutation']) declare scope: 'Read-Only Diagnostics' | 'Full Troubleshooting Mutation';
  @ApiProperty({ minLength: 5, maxLength: 2000 }) @IsString() @MinLength(5) @MaxLength(2000) declare justification: string;
}
