// RESPONSIBILITY: Sanitized DTOs aligned with live PG manager_member_id_cards column widths.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { MANAGER_ID_CARD_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

export class ManagerIdCardListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() memberId?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class GenerateManagerIdCardDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() memberId!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ID_CARD_LIMITS.TEMPLATE_CODE_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ID_CARD_LIMITS.TEMPLATE_CODE_MAX)
  templateCode?: string;
}
