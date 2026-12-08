// RESPONSIBILITY: Validated DTOs with Swagger metadata for staff directory CRUD.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ADMIN_STAFF_STATUS_VALUES } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import type { AdminStaffAccountStatus } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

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

export class AdminStaffDirectoryCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  masterUserId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchManagerAssignmentId?: string;

  @ApiPropertyOptional({ example: 'STF-001' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  staffCode?: string;

  @ApiProperty({ example: 'Vikram Singh' })
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'vikram.singh' })
  @IsString()
  @MaxLength(60)
  username!: string;

  @ApiProperty({ example: 'vikram@studyhub.in' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MaxLength(32)
  phone!: string;

  @ApiPropertyOptional({ example: 'Manager' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  roleLabel?: string;

  @ApiPropertyOptional({ enum: ADMIN_STAFF_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_STAFF_STATUS_VALUES)
  status?: AdminStaffAccountStatus;

  @ApiPropertyOptional({ example: '2500000', description: 'Monthly base salary in minor units' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  baseSalaryMinor?: string;

  @ApiPropertyOptional({ example: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @ApiPropertyOptional({ type: AdminStaffBankDetailsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AdminStaffBankDetailsDto)
  bankDetails?: AdminStaffBankDetailsDto;
}

export class AdminStaffDirectoryUpdateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  roleLabel?: string;

  @ApiPropertyOptional({ enum: ADMIN_STAFF_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_STAFF_STATUS_VALUES)
  status?: AdminStaffAccountStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  baseSalaryMinor?: string;

  @ApiPropertyOptional({ type: AdminStaffBankDetailsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AdminStaffBankDetailsDto)
  bankDetails?: AdminStaffBankDetailsDto;
}
