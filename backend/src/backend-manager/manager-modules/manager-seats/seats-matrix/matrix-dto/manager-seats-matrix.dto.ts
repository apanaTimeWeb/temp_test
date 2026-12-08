// RESPONSIBILITY: Validated DTOs for manager seats matrix queries and allocation commands.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class ManagerSeatsMatrixQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  shiftId?: string;
}

export class AllocateManagerSeatDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiProperty()
  @IsUUID('4')
  seatId!: string;

  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty()
  @IsUUID('4')
  shiftId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  durationDays?: number;
}
