// RESPONSIBILITY: DTOs for admin support tickets (Rule 37, Rule 116).
// FLOW: AdminSettingsSupportCommandController | AdminSettingsSupportQueryController | AdminSettingsSupportService -> DTOs

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

const SUPPORT_PRIORITIES = ['low', 'medium', 'high', 'critical', 'urgent', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'URGENT'] as const;

export class AdminSettingsSupportCreateTicketDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ enum: ['bug', 'feature', 'billing', 'other', 'BUG', 'FEATURE', 'BILLING', 'OTHER'] })
  @IsIn(['bug', 'feature', 'billing', 'other', 'BUG', 'FEATURE', 'BILLING', 'OTHER'])
  declare category: 'bug' | 'feature' | 'billing' | 'other' | 'BUG' | 'FEATURE' | 'BILLING' | 'OTHER';

  @ApiProperty({ example: 'Biometric sync delayed at branch gate', minLength: 3, maxLength: 160 })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  declare subject: string;

  @ApiProperty({ minLength: 5, maxLength: 4000 })
  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  declare description: string;

  @ApiPropertyOptional({ enum: SUPPORT_PRIORITIES, default: 'MEDIUM' })
  @IsOptional()
  @IsIn(SUPPORT_PRIORITIES)
  declare priority?: (typeof SUPPORT_PRIORITIES)[number];
}

export class AdminSettingsSupportReplyDto {
  @ApiProperty({ example: 'Issue persists after clearing browser cache.', minLength: 2, maxLength: 4000 })
  @IsString()
  @MinLength(2)
  @MaxLength(4000)
  declare message: string;
}

export class AdminSettingsSupportUpdateStatusDto {
  @ApiProperty({ enum: ['OPEN', 'CLOSED'], example: 'CLOSED' })
  @IsIn(['OPEN', 'CLOSED'])
  declare status: 'OPEN' | 'CLOSED';
}

export class AdminSettingsSupportDetailQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminSettingsSupportListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
