// RESPONSIBILITY: Validated DTOs for manager QR attendance scanner.
// FLOW: ManagerAttendanceQrScannerCommandController | ManagerAttendanceQrScannerQueryController | ManagerAttendanceQrScannerRepository | ManagerAttendanceQrScannerRepositoryBase | +1 more -> ManagerQrScannerRecentQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerQrScannerRecentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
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
  @MaxLength(64)
  smartId?: string;

  @ApiPropertyOptional({ enum: ['AUTO', 'CHECK_IN', 'CHECK_OUT'] })
  @IsOptional()
  @IsIn(['AUTO', 'CHECK_IN', 'CHECK_OUT'])
  action?: 'AUTO' | 'CHECK_IN' | 'CHECK_OUT';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  overrideEarly?: boolean;
}
