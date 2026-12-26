// RESPONSIBILITY: Validated approval/rejection payload DTO for petty-cash expenses (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingExpensesCommandController -> AdminAccountingExpenseApprovalDto -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class AdminAccountingExpenseApprovalDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsIn(['APPROVED', 'REJECTED'])
  declare status: 'APPROVED' | 'REJECTED';

  /** Accepted for payload compatibility only; ignored in favor of verified JWT actorId. */
  @ApiPropertyOptional({ maxLength: 120, deprecated: true })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare approvedBy?: string;

  @ApiPropertyOptional({ maxLength: 255, description: 'Mandatory (5-255 chars) when status is REJECTED' })
  @ValidateIf((o: AdminAccountingExpenseApprovalDto) => o.status === 'REJECTED')
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(255)
  declare rejectionReason?: string;
}
