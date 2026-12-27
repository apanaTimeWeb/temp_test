// RESPONSIBILITY: Sanitized DTOs aligned with live PG admin_members column widths and enum paymentMode.
// FLOW: CommandController -> ValidationPipe -> CreateManagerNewAdmissionDto -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional,
  IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';

import {
  MANAGER_NEW_ADMISSION_LIMITS,
  MANAGER_NEW_ADMISSION_PAYMENT_MODES,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerAdmissionDocumentDto,
  UploadMemberDocumentMetaDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission-base.dto.js';

export { ManagerAdmissionDocumentDto, UploadMemberDocumentMetaDto };

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class CreateManagerNewAdmissionDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() branchId!: string;
  @ApiProperty({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX) fullName!: string;
  @ApiProperty() @IsString() @Matches(/^[6-9]\d{9}$/, { message: 'Must be a valid 10-digit mobile number starting with 6-9' }) phone!: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.EMAIL_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsEmail() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.EMAIL_MAX) email?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.GENDER_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.GENDER_MAX) gender?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dob?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.ADDRESS_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.ADDRESS_MAX) address?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX) parentName?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^[6-9]\d{9}$/, { message: 'Parent phone must be a valid 10-digit mobile number' }) parentPhone?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.EMAIL_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsEmail() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.EMAIL_MAX) parentEmail?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.CATEGORY_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.CATEGORY_MAX) category?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.DEPARTMENT_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.DEPARTMENT_MAX) department?: string;
  @ApiPropertyOptional({ maxLength: 16 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(16) bloodGroup?: string;
  @ApiPropertyOptional({ maxLength: 500 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(500) medicalIssues?: string;
  @ApiPropertyOptional({ maxLength: 255 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(255) disability?: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID() shiftId!: string;
  @ApiPropertyOptional({ type: [String], description: 'Additional shift UUIDs for multi-shift admissions' })
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsUUID('4', { each: true }) additionalShiftIds?: string[];
  @ApiProperty({ format: 'uuid' }) @IsUUID() seatId!: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() lockerId?: string;
  @ApiPropertyOptional({ format: 'uuid', description: 'Optional membership plan UUID; omit for manual shift-based admission.' }) @IsOptional() @IsUUID() planId?: string;
  @ApiPropertyOptional({ minimum: 1, maximum: 730, description: 'Custom validity days used only in manual (no-plan) mode; defaults to 30.' }) @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(730) durationDays?: number;
  @ApiProperty({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX }) @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX) amountPaidMinor!: number;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX) dueFeeMinor?: number;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX) registrationFeeMinor?: number;
  @ApiPropertyOptional({ description: 'Explicit flag required when waiving or reducing the configured defaultRegistrationFee' }) @IsOptional() @IsBoolean() waiveRegistrationFee?: boolean;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX) manualDiscountMinor?: number;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX) securityDepositMinor?: number;
  @ApiProperty({ enum: MANAGER_NEW_ADMISSION_PAYMENT_MODES })
  @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_NEW_ADMISSION_PAYMENT_MODES) paymentMode!: string;
  @ApiPropertyOptional({ enum: ['full', 'partial'] }) @IsOptional() @IsIn(['full', 'partial']) paymentType?: 'full' | 'partial';
  @ApiPropertyOptional() @IsOptional() @IsDateString() promiseDueDate?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() couponId?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.COUPON_CODE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.COUPON_CODE_MAX) couponCode?: string;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX) discountMinor?: number;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.REMARK_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.REMARK_MAX) promiseRemarks?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.REMARK_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.REMARK_MAX) remarks?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() referredByMemberId?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX) referredBy?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() enquiryId?: string;
  @ApiPropertyOptional({ type: [ManagerAdmissionDocumentDto] }) @IsOptional() @IsArray() @ArrayMaxSize(MANAGER_NEW_ADMISSION_LIMITS.DOCS_MAX) @ValidateNested({ each: true }) @Type(() => ManagerAdmissionDocumentDto) documents?: ManagerAdmissionDocumentDto[];
}

export {
  ManagerNewAdmissionOptionsQueryDto,
  ManagerNewAdmissionValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission-extra.dto.js';
