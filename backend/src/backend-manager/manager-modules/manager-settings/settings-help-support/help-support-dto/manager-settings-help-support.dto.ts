// RESPONSIBILITY: Validated DTOs for manager help and support.
// FLOW: ManagerSettingsHelpSupportCommandController | ManagerSettingsHelpSupportQueryController | ManagerSettingsHelpSupportRepository | ManagerSettingsHelpSupportService -> ManagerHelpSupportQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerHelpSupportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class CreateManagerSupportTicketDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  category!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  subject!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  priority?: string;
}
