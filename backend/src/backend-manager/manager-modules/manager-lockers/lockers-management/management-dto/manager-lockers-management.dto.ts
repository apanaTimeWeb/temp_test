// RESPONSIBILITY: Validated DTOs for manager lockers management.
// FLOW: ManagerLockersManagementCommandController | ManagerLockersManagementQueryController | ManagerLockersManagementRepository | ManagerLockersManagementRepositoryBase | +1 more -> ManagerLockersListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerLockersListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerLockerDto {
  @ApiProperty({ maxLength: 32 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  lockerCode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  keyNumber?: string;

  @ApiPropertyOptional({ enum: ['FREE', 'MAINTENANCE'] })
  @IsOptional()
  @IsIn(['FREE', 'MAINTENANCE'])
  status?: 'FREE' | 'MAINTENANCE';
}

export class AllotManagerLockerDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  keyNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  allottedByStaffId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  allottedByManager?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

export class ReportLostLockerKeyDto {
  @ApiProperty({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000000000)
  fineMinor!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  deductFromDeposit?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  vacateNow?: boolean;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
