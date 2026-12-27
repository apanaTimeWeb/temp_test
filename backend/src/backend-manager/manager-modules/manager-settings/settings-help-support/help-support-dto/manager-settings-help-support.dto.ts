// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG widths and enums for help & support.
// FLOW: HTTP controllers -> ValidationPipe -> manager-settings-help-support.dto.ts -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import {
  MANAGER_SUPPORT_TICKET_PRIORITIES,
  MANAGER_SUPPORT_TICKET_STATUSES,
  type ManagerSupportTicketPriority,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';

function cleanSupportInput(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
}

export class ManagerHelpSupportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_SUPPORT_TICKET_STATUSES, 'ALL'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsOptional()
  @IsIn([...MANAGER_SUPPORT_TICKET_STATUSES, 'ALL'])
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerSupportTicketDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ maxLength: 64 })
  @Transform(({ value }) => cleanSupportInput(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  category!: string;

  @ApiProperty({ maxLength: 180 })
  @Transform(({ value }) => cleanSupportInput(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  subject!: string;

  @ApiProperty({ maxLength: 2000 })
  @Transform(({ value }) => cleanSupportInput(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @ApiPropertyOptional({ enum: MANAGER_SUPPORT_TICKET_PRIORITIES })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsOptional()
  @IsIn(MANAGER_SUPPORT_TICKET_PRIORITIES)
  priority?: ManagerSupportTicketPriority;
}

export class ReplyManagerSupportTicketDto {
  @ApiProperty({ minLength: 2, maxLength: 4000 })
  @Transform(({ value }) => cleanSupportInput(value))
  @IsString()
  @MinLength(2)
  @MaxLength(4000)
  message!: string;
}

export class UpdateManagerSupportTicketStatusDto {
  @ApiProperty({ enum: ['OPEN', 'CLOSED'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(['OPEN', 'CLOSED'])
  status!: 'OPEN' | 'CLOSED';
}
