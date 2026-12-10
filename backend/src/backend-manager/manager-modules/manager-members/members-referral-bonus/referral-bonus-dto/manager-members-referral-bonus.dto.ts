// RESPONSIBILITY: Validated DTOs for manager referral bonus.
// FLOW: ManagerMembersReferralBonusCommandController | ManagerMembersReferralBonusQueryController | ManagerMembersReferralBonusRepository | ManagerMembersReferralBonusService -> ManagerReferralBonusListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerReferralBonusListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}

export class CreateManagerReferralBonusDto {
  @ApiProperty()
  @IsUUID('4')
  referrerMemberId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  referredMemberName!: string;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  bonusMinor!: number;
}

export class ApproveManagerReferralBonusDto {
  @ApiPropertyOptional({ minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  redeemAmountMinor?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  method?: string;
}
