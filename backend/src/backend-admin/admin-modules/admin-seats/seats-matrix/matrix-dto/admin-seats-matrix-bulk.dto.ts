// RESPONSIBILITY: Validated DTO for safe bulk seat soft-deletion (From X to Y) in seats-matrix.
// FLOW: AdminSeatsMatrixCommandController -> AdminSeatsMatrixService -> AdminSeatsMatrixBulkDeleteDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class AdminSeatsMatrixBulkDeleteDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiPropertyOptional({ example: 'S-', maxLength: 16 })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare prefix?: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 9999 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999)
  declare startNumber: number;

  @ApiProperty({ example: 50, minimum: 1, maximum: 9999 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999)
  declare endNumber: number;

  @ApiPropertyOptional({ example: 2, minimum: 1, maximum: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  declare padWidth?: number;
}

export class AdminSeatsMatrixBulkCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiPropertyOptional({ example: 'S-', maxLength: 16 })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare prefix?: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 9999 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999)
  declare startNumber: number;

  @ApiProperty({ example: 50, minimum: 1, maximum: 9999 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999)
  declare endNumber: number;

  @ApiPropertyOptional({ example: 1, minimum: 1, maximum: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  declare padWidth?: number;

  @ApiPropertyOptional({ example: 'FREE' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare status?: 'FREE' | 'MAINTENANCE';

  @ApiPropertyOptional({ example: 'Standard', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare zoneLabel?: string;
}
