// RESPONSIBILITY: Request DTOs for auto-suspend rules & execution (Rule 37, Rule 116).
// FLOW: AdminFinanceAutoSuspendCommandController | AdminFinanceAutoSuspendQueryController | AdminFinanceAutoSuspendService -> AdminFinanceAutoSuspendUpsertDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminFinanceAutoSuspendUpsertDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare enabled?: boolean;

  @ApiPropertyOptional({ default: 7, minimum: 0, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  declare overdueGraceDays?: number;

  @ApiPropertyOptional({ default: 14, minimum: 1, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  declare maxConsecutiveAbsentDays?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare releaseSeatOnSuspend?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  declare absenteeThresholdDays?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 90 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  declare feeOverdueThresholdDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  declare autoReleaseSeat?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  declare sendWhatsappWarning?: boolean;
}

export class AdminFinanceAutoSuspendListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ example: 'rag' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  format?: string;
}
