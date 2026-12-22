// RESPONSIBILITY: Validated DTOs for manager seat gap revenue report (Rules 3, 37, 95).
// FLOW: HTTP query/body -> ManagerSeatGapReportQueryDto | UpdateManagerSeatGapStatusDto -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ManagerSeatGapStatus } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';

export class ManagerSeatGapReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (forbidden if conflicting with JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateManagerSeatGapStatusDto {
  @ApiProperty({ enum: ManagerSeatGapStatus })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @IsNotEmpty()
  @IsEnum(ManagerSeatGapStatus)
  status!: ManagerSeatGapStatus;
}
