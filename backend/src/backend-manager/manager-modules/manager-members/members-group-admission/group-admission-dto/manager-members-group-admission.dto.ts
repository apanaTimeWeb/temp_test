// RESPONSIBILITY: Validated DTOs for manager group admission.
// FLOW: ManagerMembersGroupAdmissionCommandController | ManagerMembersGroupAdmissionQueryController | ManagerMembersGroupAdmissionRepository | ManagerMembersGroupAdmissionRepositoryBase | +2 more -> GroupAdmissionMemberItemDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class GroupAdmissionMemberItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Must be a valid 10-digit mobile number starting with 6-9' })
  phone!: string;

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

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  groupName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organizationName?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  coordinatorName!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Coordinator phone must be a valid 10-digit mobile number' })
  coordinatorPhone!: string;

  @ApiProperty()
  @IsUUID('4')
  planId!: string;

  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  discountMinor?: number;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountPaidMinor!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  paymentMode!: string;

  @ApiProperty({ type: [GroupAdmissionMemberItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => GroupAdmissionMemberItemDto)
  members!: GroupAdmissionMemberItemDto[];
}

export class ManagerGroupAdmissionListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}
