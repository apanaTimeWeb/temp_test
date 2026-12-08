// RESPONSIBILITY: Validated DTOs for manager QR attendance scanner.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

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
