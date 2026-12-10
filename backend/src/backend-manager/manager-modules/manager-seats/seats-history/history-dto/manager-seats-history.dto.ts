// RESPONSIBILITY: Validated query DTO for manager seat allocation history.
// FLOW: ManagerSeatsHistoryQueryController | ManagerSeatsHistoryRepository | ManagerSeatsHistoryService -> ManagerSeatsHistoryQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerSeatsHistoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  seatId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}
