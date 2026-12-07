// RESPONSIBILITY: Validated DTOs for manager new member admission.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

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

export class CreateManagerNewAdmissionDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Must be a valid 10-digit mobile number starting with 6-9' })
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dob?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[6-9]\d{9}$/, { message: 'Parent phone must be a valid 10-digit mobile number' })
  parentPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  parentEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty()
  @IsUUID('4')
  shiftId!: string;

  @ApiProperty()
  @IsUUID('4')
  seatId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  lockerId?: string;

  @ApiProperty()
  @IsUUID('4')
  planId!: string;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountPaidMinor!: number;

  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  dueFeeMinor?: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  paymentMode!: string;

  @ApiPropertyOptional({ enum: ['full', 'partial'] })
  @IsOptional()
  @IsIn(['full', 'partial'])
  paymentType?: 'full' | 'partial';

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  promiseDueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  promiseRemarks?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  referredByMemberId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  enquiryId?: string;

  @ApiPropertyOptional({ type: [ManagerAdmissionDocumentDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ManagerAdmissionDocumentDto)
  documents?: ManagerAdmissionDocumentDto[];
}

export class ManagerNewAdmissionOptionsQueryDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;
}
