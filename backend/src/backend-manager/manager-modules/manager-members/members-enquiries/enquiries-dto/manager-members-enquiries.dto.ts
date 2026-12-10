// RESPONSIBILITY: Validated DTOs for manager CRM enquiries and follow-ups.
// FLOW: ManagerMembersEnquiriesCommandController | ManagerMembersEnquiriesQueryController | ManagerMembersEnquiriesRepository | ManagerMembersEnquiriesRepositoryBase | +1 more -> ManagerEnquiriesListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_MEMBERS_ENQUIRY_STATUSES } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';

export class ManagerEnquiriesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_MEMBERS_ENQUIRY_STATUSES })
  @IsOptional()
  @IsIn(MANAGER_MEMBERS_ENQUIRY_STATUSES)
  status?: string;
}

export class CreateManagerEnquiryDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Enter a valid 10-digit mobile number' })
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  preferredShift?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  handledBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddManagerEnquiryFollowUpDto {
  @ApiProperty()
  @IsDateString()
  date!: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  remark!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  byStaffName?: string;
}

export class UpdateManagerEnquiryStatusDto {
  @ApiProperty({ enum: MANAGER_MEMBERS_ENQUIRY_STATUSES })
  @IsIn(MANAGER_MEMBERS_ENQUIRY_STATUSES)
  status!: (typeof MANAGER_MEMBERS_ENQUIRY_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
