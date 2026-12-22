// RESPONSIBILITY: Document sub-DTO for manager new member admission (Rule 75).
// FLOW: CreateManagerNewAdmissionDto -> ManagerAdmissionDocumentDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ManagerAdmissionDocumentDto {
  @ApiProperty({ maxLength: 64 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;

  @ApiProperty({ maxLength: 64 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  type!: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  number?: string;

  @ApiProperty({ maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName!: string;

  @ApiPropertyOptional({ enum: ['Verified', 'Pending', 'Rejected'] })
  @IsOptional()
  @IsIn(['Verified', 'Pending', 'Rejected'])
  status?: 'Verified' | 'Pending' | 'Rejected';

  @ApiProperty({ maxLength: 64 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  uploadDate!: string;
}

export class UploadMemberDocumentMetaDto {
  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  id?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  type?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  number?: string;
}
