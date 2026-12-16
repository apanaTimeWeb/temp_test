// RESPONSIBILITY: Validated DTOs for manager member complaints.
// FLOW: ManagerCommunicationComplaintsCommandController | ManagerCommunicationComplaintsQueryController | ManagerCommunicationComplaintsRepository | ManagerCommunicationComplaintsService -> ManagerComplaintsQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_COMPLAINT_STATUSES } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

export class ManagerComplaintsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_COMPLAINT_STATUSES })
  @IsOptional()
  @IsIn(MANAGER_COMPLAINT_STATUSES)
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerComplaintDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  priority?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  seatNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  studentPhone?: string;
}

export class ResolveManagerComplaintDto {
  @ApiProperty({ enum: MANAGER_COMPLAINT_STATUSES })
  @IsIn(MANAGER_COMPLAINT_STATUSES)
  status!: (typeof MANAGER_COMPLAINT_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolvedNote?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  escalateToHq?: boolean;
}
