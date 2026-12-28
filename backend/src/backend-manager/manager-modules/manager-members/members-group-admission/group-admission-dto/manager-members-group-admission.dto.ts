// RESPONSIBILITY: Sanitized and live-PG-aligned DTOs for manager group admission.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  MANAGER_GROUP_ADMISSION_LIMITS,
  MANAGER_GROUP_ADMISSION_PAYMENT_MODES,
  type ManagerGroupPaymentMode,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class GroupAdmissionMemberItemDto {
  @ApiProperty({ maxLength: MANAGER_GROUP_ADMISSION_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_GROUP_ADMISSION_LIMITS.NAME_MAX)
  fullName!: string;

  @ApiProperty()
  @IsString() @Matches(/^[6-9]\d{9}$/, { message: 'Must be a valid 10-digit mobile number starting with 6-9' })
  phone!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_GROUP_ADMISSION_LIMITS.EMAIL_MAX })
  @Transform(({ value }) => {
    const clean = sanitizeOptional(value);
    return typeof clean === 'string' ? clean.toLowerCase() : undefined;
  })
  @IsOptional() @IsEmail() @MaxLength(MANAGER_GROUP_ADMISSION_LIMITS.EMAIL_MAX)
  email?: string;

  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() planId?: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID() shiftId!: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID() seatId!: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() lockerId?: string;
  @ApiPropertyOptional({ maxLength: 24 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(24) gender?: string;
  @ApiPropertyOptional({ maxLength: 10 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(10) dob?: string;
  @ApiPropertyOptional({ maxLength: 80 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(80) department?: string;
  @ApiPropertyOptional({ maxLength: 255 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(255) address?: string;
  @ApiPropertyOptional({ maxLength: 16 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(16) bloodGroup?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(120) guardianName?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^[6-9]\d{9}$/, { message: 'Guardian phone must be a valid 10-digit mobile number' }) parentPhone?: string;
  @ApiPropertyOptional({ enum: MANAGER_GROUP_ADMISSION_PAYMENT_MODES })
  @Transform(({ value }) => normalizeUpper(value)) @IsOptional() @IsIn(MANAGER_GROUP_ADMISSION_PAYMENT_MODES) paymentMode?: ManagerGroupPaymentMode;
}

export class CreateManagerGroupAdmissionDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() branchId!: string;

  @ApiProperty({ maxLength: MANAGER_GROUP_ADMISSION_LIMITS.GROUP_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_GROUP_ADMISSION_LIMITS.GROUP_NAME_MAX)
  groupName!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_GROUP_ADMISSION_LIMITS.ORG_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_GROUP_ADMISSION_LIMITS.ORG_NAME_MAX)
  organizationName?: string;

  @ApiProperty({ maxLength: MANAGER_GROUP_ADMISSION_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_GROUP_ADMISSION_LIMITS.NAME_MAX)
  coordinatorName!: string;

  @ApiProperty()
  @IsString() @Matches(/^[6-9]\d{9}$/, { message: 'Coordinator phone must be a valid 10-digit mobile number' })
  coordinatorPhone!: string;

  @ApiProperty({ format: 'uuid' }) @IsUUID() planId!: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MAX })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MAX)
  discountMinor?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MAX })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MAX)
  dueFeeMinor?: number;

  @ApiProperty({ minimum: MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MIN, maximum: MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MAX })
  @Type(() => Number) @IsInt() @Min(MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MIN) @Max(MANAGER_GROUP_ADMISSION_LIMITS.AMOUNT_MAX)
  amountPaidMinor!: number;

  @ApiProperty({ enum: MANAGER_GROUP_ADMISSION_PAYMENT_MODES })
  @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_GROUP_ADMISSION_PAYMENT_MODES)
  paymentMode!: ManagerGroupPaymentMode;

  @ApiProperty({ type: [GroupAdmissionMemberItemDto] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MANAGER_GROUP_ADMISSION_LIMITS.MEMBERS_MAX)
  @ValidateNested({ each: true }) @Type(() => GroupAdmissionMemberItemDto)
  members!: GroupAdmissionMemberItemDto[];
}

export class ManagerGroupAdmissionListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ maxLength: 100 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(100) search?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}
