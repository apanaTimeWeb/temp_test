// RESPONSIBILITY: Validated DTOs for manager QR attendance scanner.
// FLOW: ManagerAttendanceQrScannerCommandController | ManagerAttendanceQrScannerQueryController | ManagerAttendanceQrScannerRepository | ManagerAttendanceQrScannerRepositoryBase | +1 more -> ManagerQrScannerRecentQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerQrScannerRecentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}

export class ScanManagerQrAttendanceDto {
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

  @ApiPropertyOptional({ enum: ['AUTO', 'CHECK_IN', 'CHECK_OUT'] })
  @IsOptional()
  @IsIn(['AUTO', 'CHECK_IN', 'CHECK_OUT'])
  action?: 'AUTO' | 'CHECK_IN' | 'CHECK_OUT';
}
