// RESPONSIBILITY: Request/response contract for security-audit-logs (query); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSecurityAuditLogsRepository | SuperadminSecurityAuditLogsService | superadmin-security-audit-logs-response.mapper.ts -> SuperadminSecurityAuditLogsQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export interface SuperadminSecurityAuditLogItemDto {
  readonly id: string;
  readonly actorId: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly occurredAt: string;
}

export interface SuperadminSecurityAuditLogsPaginationMetaDto {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface SuperadminSecurityAuditLogsJsonResponseDto {
  readonly total: number;
  readonly items: readonly SuperadminSecurityAuditLogItemDto[];
  readonly meta?: SuperadminSecurityAuditLogsPaginationMetaDto;
}

export interface SuperadminSecurityAuditLogsRagResponseDto {
  readonly format: 'rag';
  readonly module: 'superadmin-security-audit-logs';
  readonly document: string;
}

export class SuperadminSecurityAuditLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ description: 'Optional operation name filter.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  operation?: string;

  @ApiPropertyOptional({ description: 'Optional actorId filter.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  actorId?: string;
}
