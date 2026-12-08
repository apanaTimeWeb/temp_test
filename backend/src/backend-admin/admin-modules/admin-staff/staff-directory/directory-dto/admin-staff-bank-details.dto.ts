// RESPONSIBILITY: Leaf bank details DTO for staff directory to avoid circular ESM imports.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AdminStaffBankDetailsDto {
  @ApiPropertyOptional({ example: 'XXXX1234' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  accountNoMasked?: string;

  @ApiPropertyOptional({ example: 'HDFC0001234' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ifsc?: string;

  @ApiPropertyOptional({ example: 'HDFC Bank' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  bankName?: string;
}
