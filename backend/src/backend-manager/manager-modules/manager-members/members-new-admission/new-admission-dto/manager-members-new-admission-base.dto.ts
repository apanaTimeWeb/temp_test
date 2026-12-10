// RESPONSIBILITY: Document sub-DTO for manager new member admission (Rule 75).
// FLOW: CreateManagerNewAdmissionDto -> ManagerAdmissionDocumentDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ManagerAdmissionDocumentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  type!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  number?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fileName!: string;

  @ApiPropertyOptional({ enum: ['Verified', 'Pending', 'Rejected'] })
  @IsOptional()
  @IsIn(['Verified', 'Pending', 'Rejected'])
  status?: 'Verified' | 'Pending' | 'Rejected';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  uploadDate!: string;
}
