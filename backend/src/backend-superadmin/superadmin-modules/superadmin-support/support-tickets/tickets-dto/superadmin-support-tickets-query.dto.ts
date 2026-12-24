// RESPONSIBILITY: Query DTO and Zod schema for support-tickets listing.
// FLOW: QueryController -> Service -> SuperadminSupportTicketListQuerySchema / DTO

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_SUPPORT_TICKETS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';

export const SuperadminSupportTicketListQuerySchema = z.object({
  status: z.string().trim().max(40).optional(),
  priority: z.string().trim().max(40).optional(),
  category: z.string().trim().max(80).optional(),
  search: z.string().trim().max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SEARCH_LENGTH).optional(),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_PAGE)
    .default(SUPERADMIN_SUPPORT_TICKETS_LIMITS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_LIMIT)
    .default(SUPERADMIN_SUPPORT_TICKETS_LIMITS.DEFAULT_LIMIT),
}).strict();

export class SuperadminSupportTicketListQueryDto {
  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  priority?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_PAGE, default: SUPERADMIN_SUPPORT_TICKETS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_PAGE)
  page: number = SUPERADMIN_SUPPORT_TICKETS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ minimum: 1, maximum: SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_LIMIT, default: SUPERADMIN_SUPPORT_TICKETS_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_SUPPORT_TICKETS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export const SuperadminSupportTicketLibrariesQuerySchema = z.object({
  search: z.string().trim().max(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SEARCH_LENGTH).optional(),
}).strict();

export class SuperadminSupportTicketLibrariesQueryDto {
  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SUPPORT_TICKETS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;
}
