// RESPONSIBILITY: Request DTOs for member enquiries & follow-ups (Rule 37, Rule 116).
// FLOW: AdminMembersEnquiriesCommandController | AdminMembersEnquiriesQueryController | AdminMembersEnquiriesService -> AdminMembersEnquiryCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersEnquiryCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'Rohan Kulkarni', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name: string;

  @ApiProperty({ example: '9876543210', maxLength: 32 })
  @IsString()
  @MinLength(7)
  @MaxLength(32)
  declare phone: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare preferredShift?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare source?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare handledBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare notes?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  declare enquiryDate?: string;
}

export class AdminMembersEnquiryStatusUpdateDto {
  @ApiProperty({ enum: ['NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST'] })
  @IsIn(['NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST'])
  declare status: 'NEW' | 'FOLLOW_UP' | 'VISITED' | 'CONVERTED' | 'LOST';

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare lostReason?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare convertedMemberId?: string;
}

export class AdminMembersEnquiryFollowUpDto {
  @ApiProperty({ example: '2026-11-05' })
  @IsDateString()
  declare followUpDate: string;

  @ApiProperty({ minLength: 3, maxLength: 255 })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  declare remark: string;

  @ApiProperty({ example: 'Vikram Singh', maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare byStaff: string;
}

export class AdminMembersEnquiriesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST'] })
  @IsOptional()
  @IsIn(['NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST'])
  declare status?: 'NEW' | 'FOLLOW_UP' | 'VISITED' | 'CONVERTED' | 'LOST';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare format?: string;
  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
