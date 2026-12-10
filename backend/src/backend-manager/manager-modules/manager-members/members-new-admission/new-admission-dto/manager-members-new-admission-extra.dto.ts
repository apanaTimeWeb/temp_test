// RESPONSIBILITY: Validated DTOs for manager new member admission.
// FLOW: controllers/services -> ManagerNewAdmissionOptionsQueryDto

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

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerNewAdmissionOptionsQueryDto extends PaginationQueryDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;
}
