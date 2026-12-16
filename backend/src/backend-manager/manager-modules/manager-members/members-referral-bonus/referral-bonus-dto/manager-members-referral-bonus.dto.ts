// RESPONSIBILITY: Validated DTOs for manager referral bonus.
// FLOW: ManagerMembersReferralBonusCommandController | ManagerMembersReferralBonusQueryController | ManagerMembersReferralBonusRepository | ManagerMembersReferralBonusService -> ManagerReferralBonusListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerReferralBonusListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerReferralBonusDto {
  @ApiProperty()
  @IsUUID('4')
  referrerMemberId!: string;

  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  referredMemberName!: string;

  @ApiProperty({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  bonusMinor!: number;
}

export class ApproveManagerReferralBonusDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000000000)
  redeemAmountMinor?: number;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  method?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
