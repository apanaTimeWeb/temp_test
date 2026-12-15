// RESPONSIBILITY: Request DTO for creating a blacklist entry (Rule 37, Rule 116).
// FLOW: AdminMembersBlacklistCommandController | AdminMembersBlacklistQueryController | AdminMembersBlacklistService -> AdminMembersBlacklistCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersBlacklistCreateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiProperty({ example: 'Vikram Rajput', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare studentName: string;

  @ApiProperty({ example: '+91 90000 00001', maxLength: 32 })
  @IsString()
  @MinLength(7)
  @MaxLength(32)
  declare phone: string;

  @ApiProperty({ minLength: 5 })
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  declare reason: string;

  @ApiPropertyOptional({ enum: ['THEFT_STOLEN_PROPERTY', 'INDISCIPLINE_MISCONDUCT', 'DISCIPLINE', 'PHYSICAL_ALTERCATION', 'PROPERTY_VANDALISM', 'UNAUTHORIZED_OCCUPANCY', 'FEE_DEFAULT_FRAUD', 'OTHER'], default: 'OTHER' })
  @IsOptional()
  @IsIn(['THEFT_STOLEN_PROPERTY', 'INDISCIPLINE_MISCONDUCT', 'DISCIPLINE', 'PHYSICAL_ALTERCATION', 'PROPERTY_VANDALISM', 'UNAUTHORIZED_OCCUPANCY', 'FEE_DEFAULT_FRAUD', 'OTHER'])
  declare category?: string;

  @ApiPropertyOptional({ enum: ['NETWORK_WIDE', 'BRANCH_SPECIFIC'], default: 'BRANCH_SPECIFIC' })
  @IsOptional()
  @IsIn(['NETWORK_WIDE', 'BRANCH_SPECIFIC'])
  declare banScope?: string;

  @ApiPropertyOptional({ enum: ['PERMANENT', 'TEMPORARY', 'TEMPORARY_30_DAYS', 'TEMPORARY_90_DAYS', 'TEMPORARY_180_DAYS', 'TEMPORARY_1_YEAR'], default: 'PERMANENT' })
  @IsOptional()
  @IsIn(['PERMANENT', 'TEMPORARY', 'TEMPORARY_30_DAYS', 'TEMPORARY_90_DAYS', 'TEMPORARY_180_DAYS', 'TEMPORARY_1_YEAR'])
  declare banDuration?: string;

  @ApiProperty({ example: 'Admin Satyam', maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare blacklistedBy: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare previousSeat?: string;

  @ApiPropertyOptional({ example: '2027-04-03' })
  @IsOptional()
  @IsDateString()
  declare banValidUntil?: string;

  @ApiPropertyOptional({ example: '2026-10-01' })
  @IsOptional()
  @IsDateString()
  declare incidentDate?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  declare incidentLocation?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare firRefNo?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare revokedSeat?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare revokedLocker?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  declare blockedBiometric?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare confiscatedDeposit?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare incidentNotes?: string;
}

export class AdminMembersBlacklistListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['BLACKLISTED', 'REVOKED', 'EXPIRED'] })
  @IsOptional()
  @IsIn(['BLACKLISTED', 'REVOKED', 'EXPIRED'])
  declare status?: string;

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

export class AdminMembersBlacklistRevokeDto {
  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare pardonReason?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare pardonedBy?: string;
}
