// RESPONSIBILITY: Validated DTOs for manager group admission.
// FLOW: ManagerMembersGroupAdmissionCommandController | ManagerMembersGroupAdmissionQueryController | ManagerMembersGroupAdmissionRepository | ManagerMembersGroupAdmissionRepositoryBase | +2 more -> GroupAdmissionMemberItemDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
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

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class GroupAdmissionMemberItemDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Must be a valid 10-digit mobile number starting with 6-9' })
  phone!: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  email?: string;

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
}

export class CreateManagerGroupAdmissionDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  groupName!: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  organizationName?: string;

  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  coordinatorName!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Coordinator phone must be a valid 10-digit mobile number' })
  coordinatorPhone!: string;

  @ApiProperty()
  @IsUUID('4')
  planId!: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  discountMinor?: number;

  @ApiProperty({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  amountPaidMinor!: number;

  @ApiProperty({ maxLength: 32 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  paymentMode!: string;

  @ApiProperty({ type: [GroupAdmissionMemberItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => GroupAdmissionMemberItemDto)
  members!: GroupAdmissionMemberItemDto[];
}

export class ManagerGroupAdmissionListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
