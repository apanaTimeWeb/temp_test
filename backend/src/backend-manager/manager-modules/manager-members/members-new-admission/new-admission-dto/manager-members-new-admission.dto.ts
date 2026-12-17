// RESPONSIBILITY: Validated DTOs for manager new member admission.
// FLOW: ManagerMembersNewAdmissionCommandController | ManagerMembersNewAdmissionQueryController | ManagerMembersNewAdmissionRepository | ManagerMembersNewAdmissionRepositoryBase | +1 more -> CreateManagerNewAdmissionDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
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
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { ManagerAdmissionDocumentDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission-base.dto.js';

export { ManagerAdmissionDocumentDto };

export class CreateManagerNewAdmissionDto {
  @ApiProperty() @IsUUID('4') branchId!: string;
  @ApiProperty({ maxLength: 120 }) @IsString() @IsNotEmpty() @MaxLength(120) fullName!: string;
  @ApiProperty() @IsString() @Matches(/^[6-9]\d{9}$/, { message: 'Must be a valid 10-digit mobile number starting with 6-9' }) phone!: string;
  @ApiPropertyOptional({ maxLength: 160 }) @IsOptional() @IsEmail() @MaxLength(160) email?: string;
  @ApiPropertyOptional({ maxLength: 32 }) @IsOptional() @IsString() @MaxLength(32) gender?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dob?: string;
  @ApiPropertyOptional({ maxLength: 255 }) @IsOptional() @IsString() @MaxLength(255) address?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^[6-9]\d{9}$/, { message: 'Parent phone must be a valid 10-digit mobile number' }) parentPhone?: string;
  @ApiPropertyOptional({ maxLength: 160 }) @IsOptional() @IsEmail() @MaxLength(160) parentEmail?: string;
  @ApiPropertyOptional({ maxLength: 64 }) @IsOptional() @IsString() @MaxLength(64) category?: string;
  @ApiPropertyOptional({ maxLength: 100 }) @IsOptional() @IsString() @MaxLength(100) department?: string;
  @ApiProperty() @IsUUID('4') shiftId!: string;
  @ApiProperty() @IsUUID('4') seatId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID('4') lockerId?: string;
  @ApiProperty() @IsUUID('4') planId!: string;
  @ApiProperty({ minimum: 1, maximum: 1000000000 }) @Type(() => Number) @IsInt() @Min(1) @Max(1000000000) amountPaidMinor!: number;
  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(1000000000) dueFeeMinor?: number;
  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(1000000000) securityDepositMinor?: number;
  @ApiProperty({ maxLength: 32 }) @IsString() @IsNotEmpty() @MaxLength(32) paymentMode!: string;
  @ApiPropertyOptional({ enum: ['full', 'partial'] }) @IsOptional() @IsIn(['full', 'partial']) paymentType?: 'full' | 'partial';
  @ApiPropertyOptional() @IsOptional() @IsDateString() promiseDueDate?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID('4') couponId?: string;
  @ApiPropertyOptional({ maxLength: 40 }) @IsOptional() @IsString() @MaxLength(40) couponCode?: string;
  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(1000000000) discountMinor?: number;
  @ApiPropertyOptional({ maxLength: 255 }) @IsOptional() @IsString() @MaxLength(255) promiseRemarks?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID('4') referredByMemberId?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) referredBy?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID('4') enquiryId?: string;
  @ApiPropertyOptional({ type: [ManagerAdmissionDocumentDto] }) @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => ManagerAdmissionDocumentDto) documents?: ManagerAdmissionDocumentDto[];
}

export {
  ManagerNewAdmissionOptionsQueryDto,
  ManagerNewAdmissionValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission-extra.dto.js';
