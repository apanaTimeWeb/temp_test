// RESPONSIBILITY: DTOs for lockers matrix CRUD & allotment (Rule 37, Rule 116).
// FLOW: AdminLockersMatrixCommandController | AdminLockersMatrixQueryController | AdminLockersMatrixService -> AdminLockersCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminLockersCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'L-01', minLength: 1, maxLength: 32 })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare lockerCode: string;
}

export class AdminLockersUpdateDto {
  @ApiPropertyOptional({ enum: ['FREE', 'OCCUPIED', 'MAINTENANCE', 'UNKNOWN'] })
  @IsOptional()
  @IsIn(['FREE', 'OCCUPIED', 'MAINTENANCE', 'UNKNOWN'])
  declare status?: 'FREE' | 'OCCUPIED' | 'MAINTENANCE' | 'UNKNOWN';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare allottedMemberId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare allottedByManager?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  declare allottedDate?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  declare expiryDate?: string;
}

export class AdminLockersMatrixListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'] })
  @IsOptional()
  @IsIn(['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'])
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
