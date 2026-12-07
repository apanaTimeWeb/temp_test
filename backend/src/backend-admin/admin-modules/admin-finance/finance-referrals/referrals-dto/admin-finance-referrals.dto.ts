// RESPONSIBILITY: Request DTOs for referrals and payout vouchers (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsOptional, IsString, IsUUID, Matches, Min } from 'class-validator';

export class AdminFinanceReferralCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare referrerMemberId: string;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare referredMemberNames?: string[];

  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(0)
  declare bonusEarnedMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;
}

export class AdminFinanceReferralVoucherCreateDto {
  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(1)
  declare amountMinor: number;
}
