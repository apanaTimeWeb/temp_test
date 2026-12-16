// RESPONSIBILITY: Request DTOs for member directory CRUD (Rule 37, Rule 116).
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryQueryController | AdminMembersDirectoryService -> AdminMembersDirectoryCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersDirectoryCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;
  @ApiProperty({ example: 'Aarav Sharma', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name: string;
  @ApiProperty({ example: 'aarav@example.com' })
  @IsEmail()
  @MaxLength(254)
  declare email: string;
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @MinLength(7)
  @MaxLength(32)
  declare phone: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare planId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare shiftId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare seatId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare lockerId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare enquiryId?: string;
  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare category?: string;
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare department?: string;
  @ApiProperty({ example: '2026-11-01' })
  @IsDateString()
  declare joinDate: string;
  @ApiProperty({ example: '2026-12-01' })
  @IsDateString()
  declare expiryDate: string;
  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare totalPaidMinor?: number;
  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare dueFeeMinor?: number;
  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;
}

export class AdminMembersDirectoryUpdateDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name?: string;
  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare phone?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare planId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare shiftId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare seatId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare lockerId?: string;
  @ApiPropertyOptional({ enum: ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING'])
  declare status?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'BLOCKED' | 'PENDING';
  @ApiPropertyOptional({ enum: ['PAID', 'DUE'] })
  @IsOptional()
  @IsIn(['PAID', 'DUE'])
  declare feeStatus?: 'PAID' | 'DUE';
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  declare expiryDate?: string;
  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare category?: string;
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare department?: string;
}

export class AdminMembersDirectoryGrantWaiverDto {
  @ApiProperty({ enum: ['EWS_ASSISTANCE', 'MERIT_SCHOLARSHIP', 'LATE_FEE_WAIVER', 'SPECIAL_ADMIN_DISCRETION'] })
  @IsIn(['EWS_ASSISTANCE', 'MERIT_SCHOLARSHIP', 'LATE_FEE_WAIVER', 'SPECIAL_ADMIN_DISCRETION'])
  declare category: 'EWS_ASSISTANCE' | 'MERIT_SCHOLARSHIP' | 'LATE_FEE_WAIVER' | 'SPECIAL_ADMIN_DISCRETION';

  @ApiProperty({ example: 100000, minimum: 1 })
  @IsInt()
  @Min(1)
  declare amountMinor: number;

  @ApiProperty({ example: 'Fee concession approved by Admin.', maxLength: 1000 })
  @IsString()
  @MinLength(2)
  @MaxLength(1000)
  declare reason: string;
}

export { AdminMembersDirectoryListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-extra.dto.js';
