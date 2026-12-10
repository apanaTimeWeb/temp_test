// RESPONSIBILITY: Validated DTOs for manager member ID card generator.
// FLOW: ManagerMembersIdCardGeneratorCommandController | ManagerMembersIdCardGeneratorQueryController | ManagerMembersIdCardGeneratorRepository | ManagerMembersIdCardGeneratorService -> ManagerIdCardListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerIdCardListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;
}

export class GenerateManagerIdCardDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateCode?: string;
}
