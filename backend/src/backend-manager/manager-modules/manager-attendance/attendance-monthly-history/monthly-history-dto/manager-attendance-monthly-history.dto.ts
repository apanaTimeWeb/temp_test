// RESPONSIBILITY: Validated query DTO for manager monthly attendance history.
// FLOW: ManagerAttendanceMonthlyHistoryQueryController | ManagerAttendanceMonthlyHistoryRepository | ManagerAttendanceMonthlyHistoryService -> ManagerAttendanceMonthlyHistoryQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerAttendanceMonthlyHistoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  smartId?: string;

  @ApiPropertyOptional({ example: '2026-12' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be in YYYY-MM format' })
  month?: string;
}
