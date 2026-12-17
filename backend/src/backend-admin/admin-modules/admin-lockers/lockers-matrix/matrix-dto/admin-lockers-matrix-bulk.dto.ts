// RESPONSIBILITY: Validated DTO for bulk locker generation (From X to Y) in lockers-matrix (Rule 37, Rule 116).
// FLOW: AdminLockersMatrixCommandController -> AdminLockersMatrixService -> AdminLockersBulkCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class AdminLockersBulkCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiPropertyOptional({ example: 'L-', maxLength: 16 })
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
