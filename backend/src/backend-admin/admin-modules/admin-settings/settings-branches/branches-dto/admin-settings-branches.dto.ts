// RESPONSIBILITY: Request & response DTOs for branch settings (Rule 37, Rule 116).
// FLOW: AdminSettingsBranchesCommandController | AdminSettingsBranchesMapper | AdminSettingsBranchesQueryController | AdminSettingsBranchesService -> AdminSettingsBranchUpsertRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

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

  @ApiProperty({ enum: ['ACTIVE', 'INACTIVE'] })
  declare status: 'ACTIVE' | 'INACTIVE';

  @ApiProperty({ format: 'date-time' })
  declare updatedAt: string;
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
