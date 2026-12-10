// RESPONSIBILITY: Validated DTOs for manager branch info & Wi-Fi settings.
// FLOW: ManagerSettingsBranchInfoCommandController | ManagerSettingsBranchInfoQueryController | ManagerSettingsBranchInfoRepository | ManagerSettingsBranchInfoService -> ManagerBranchInfoQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsEmail, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerBranchInfoQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}

export class UpdateManagerBranchInfoDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  timingLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supportPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  supportEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wifiSsid?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wifiPassword?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wifiSecurity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wifiFrequency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wifiInstructions?: string;
}
