// RESPONSIBILITY: Leaf bank details DTO for staff directory to avoid circular ESM imports.
// FLOW: AdminStaffDirectoryCreateDto | AdminStaffDirectoryUpdateDto -> AdminStaffBankDetailsDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class AdminStaffBankDetailsDto {
  @ApiPropertyOptional({ example: 'XXXX1234' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  @Matches(/^(?:[X*]{2,28}[A-Za-z0-9]{2,6}|[A-Za-z0-9]{1,4})$/, {
    message: 'accountNoMasked must be masked (e.g. XXXX1234)',
  })
  accountNoMasked?: string;

  @ApiPropertyOptional({ example: 'HDFC0001234' })
  @IsOptional()
  @IsString()
  @MaxLength(11)
  @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, {
    message: 'ifsc must be a valid 11-character uppercase Indian IFSC code (e.g. HDFC0001234)',
  })
  ifsc?: string;

  @ApiPropertyOptional({ example: 'HDFC Bank' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  bankName?: string;

  @ApiPropertyOptional({ example: 'manager@upi' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Matches(/^(?:$|[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,32})$/, {
    message: 'upiId must be a valid UPI ID (e.g. name@bank)',
  })
  upiId?: string;
}
