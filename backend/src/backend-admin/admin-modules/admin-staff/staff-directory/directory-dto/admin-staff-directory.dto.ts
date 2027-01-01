// RESPONSIBILITY: Validated create DTO with Swagger metadata for staff directory.
// FLOW: command controller -> service -> AdminStaffDirectoryCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsISO4217CurrencyCode,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import {
  ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY,
  ADMIN_STAFF_STATUS_VALUES,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import { AdminStaffBankDetailsDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-bank-details.dto.js';

import type { AdminStaffAccountStatus } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

export class AdminStaffDirectoryCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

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

  @ApiPropertyOptional({ example: ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/, { message: 'currency must be a 3-letter uppercase ISO-4217 code' })
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  currency?: string;

  @ApiPropertyOptional({ description: 'Optional temporary login password for Branch Manager portal access (min 12 chars)' })
  @IsOptional()
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password?: string;

  @ApiPropertyOptional({ type: AdminStaffBankDetailsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AdminStaffBankDetailsDto)
  bankDetails?: AdminStaffBankDetailsDto;
}
