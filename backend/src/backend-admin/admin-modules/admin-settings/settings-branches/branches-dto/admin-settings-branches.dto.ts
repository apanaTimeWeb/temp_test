// RESPONSIBILITY: Request & response DTOs for branch settings (Rule 37, Rule 116).
// FLOW: AdminSettingsBranchesCommandController | AdminSettingsBranchesMapper | AdminSettingsBranchesQueryController | AdminSettingsBranchesService -> AdminSettingsBranchUpsertRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminSettingsBranchCreateRequestDto {
  @ApiProperty({ example: 'South City Branch', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  declare name: string;

  @ApiPropertyOptional({ example: 'STH-02', maxLength: 30, description: 'Optional unique branch code; auto-generated if omitted' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  declare code?: string;

  @ApiProperty({ example: 'Varanasi', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  declare city: string;

  @ApiPropertyOptional({ example: 'Vikram Singh', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare managerName?: string;

  @ApiPropertyOptional({ example: '06:00 AM - 11:00 PM', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare timingLabel?: string;

  @ApiPropertyOptional({ example: '06:00 AM - 11:00 PM', maxLength: 120, description: 'Alias for timingLabel' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare workingHours?: string;

  @ApiPropertyOptional({ default: 60, minimum: 0, maximum: 50000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50000)
  declare totalCapacity?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: 10000, description: 'Optional max lockers for branch (0 = no hard cap)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  declare lockerCapacity?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  declare status?: 'ACTIVE' | 'INACTIVE';

  @ApiPropertyOptional({ example: '+91 9876543210', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare phone?: string;

  @ApiPropertyOptional({ example: '+91 9876543210', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare supportPhone?: string;

  @ApiPropertyOptional({ example: 'south@library.org', maxLength: 254 })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare email?: string;

  @ApiPropertyOptional({ example: 'south@library.org', maxLength: 254 })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare supportEmail?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare address?: string;
}

export class AdminSettingsBranchQuotaResponseDto {
  @ApiProperty({ example: 1 })
  declare used: number;

  @ApiPropertyOptional({ nullable: true, example: 3 })
  declare limit: number | null;

  @ApiPropertyOptional({ nullable: true, example: 2 })
  declare remaining: number | null;

  @ApiProperty({ example: false })
  declare isUnlimited: boolean;

  @ApiProperty({ example: false })
  declare isExceeded: boolean;

  @ApiProperty({ example: 'TRIAL' })
  declare subscriptionStatus: string;

  @ApiProperty({ example: true })
  declare hasActiveSubscription: boolean;

  @ApiProperty({ example: false })
  declare subscriptionBlocked: boolean;

  @ApiPropertyOptional({ nullable: true, example: 'Professional Tier' })
  declare planName: string | null;
}

export class AdminSettingsBranchUpsertRequestDto {
  @ApiPropertyOptional({ example: 'Vikram Singh', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare managerName?: string;

  @ApiPropertyOptional({ example: '06:00 AM - 11:00 PM', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare timingLabel?: string;

  @ApiPropertyOptional({ example: '06:00 AM - 11:00 PM', maxLength: 120, description: 'Alias for timingLabel' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare workingHours?: string;

  @ApiPropertyOptional({ default: 60, minimum: 0, maximum: 50000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50000)
  declare totalCapacity?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: 10000, description: 'Optional max lockers for branch (0 = no hard cap)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  declare lockerCapacity?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  declare status?: 'ACTIVE' | 'INACTIVE';

  @ApiPropertyOptional({ example: '+91 9876543210', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare phone?: string;

  @ApiPropertyOptional({ example: '+91 9876543210', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare supportPhone?: string;

  @ApiPropertyOptional({ example: 'branch@library.org', maxLength: 254 })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare email?: string;

  @ApiPropertyOptional({ example: 'branch@library.org', maxLength: 254 })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare supportEmail?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare address?: string;
}

export class AdminSettingsBranchResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty({ format: 'uuid' })
  declare libraryId: string;

  @ApiProperty({ format: 'uuid' })
  declare branchId: string;

  @ApiPropertyOptional()
  declare name?: string;

  @ApiPropertyOptional()
  declare code?: string;

  @ApiPropertyOptional({ nullable: true })
  declare city?: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare address?: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare phone?: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare email?: string | null;

  @ApiPropertyOptional()
  declare manager?: string;

  @ApiPropertyOptional()
  declare timing?: string;

  @ApiPropertyOptional({ nullable: true })
  declare managerName: string | null;

  @ApiPropertyOptional({ nullable: true })
  declare timingLabel: string | null;

  @ApiProperty()
  declare totalCapacity: number;

  @ApiPropertyOptional()
  declare activeSeatCount?: number;

  @ApiPropertyOptional()
  declare lockerCapacity?: number;

  @ApiPropertyOptional()
  declare activeLockerCount?: number;

  @ApiProperty({ enum: ['ACTIVE', 'INACTIVE'] })
  declare status: 'ACTIVE' | 'INACTIVE';

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;
}

export class AdminSettingsBranchManagerOptionDto {
  @ApiProperty({ format: 'uuid' })
  declare id: string;

  @ApiProperty()
  declare name: string;

  @ApiPropertyOptional({ nullable: true })
  declare roleLabel: string | null;

  @ApiProperty({ format: 'uuid' })
  declare branchId: string;

  @ApiProperty()
  declare status: string;
}

export class AdminSettingsBranchManagerOptionsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;
}

export class AdminSettingsBranchesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
