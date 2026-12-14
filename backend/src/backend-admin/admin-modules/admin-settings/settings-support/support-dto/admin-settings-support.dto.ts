// RESPONSIBILITY: DTOs for admin support tickets (Rule 37, Rule 116).
// FLOW: AdminSettingsSupportCommandController | AdminSettingsSupportService -> AdminSettingsSupportCreateTicketDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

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

  @ApiPropertyOptional({ enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'MEDIUM' })
  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  declare priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export class AdminSettingsSupportDetailQueryDto {
  @ApiPropertyOptional({ enum: ['rag'] })
  @IsOptional()
  @IsIn(['rag'])
  declare format?: 'rag';
}

export class AdminSettingsSupportListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['rag'] })
  @IsOptional()
  @IsIn(['rag'])
  declare format?: 'rag';
}
