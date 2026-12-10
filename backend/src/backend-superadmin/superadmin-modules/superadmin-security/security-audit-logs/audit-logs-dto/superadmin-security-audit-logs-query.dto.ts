// RESPONSIBILITY: Request/response contract for security-audit-logs (query); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSecurityAuditLogsRepository | SuperadminSecurityAuditLogsService | superadmin-security-audit-logs-response.mapper.ts -> SuperadminSecurityAuditLogsQueryDto

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export interface SuperadminSecurityAuditLogItemDto {
  readonly id: string;
  readonly actorId: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly occurredAt: string;
}

export interface SuperadminSecurityAuditLogsJsonResponseDto {
  readonly total: number;
  readonly items: readonly SuperadminSecurityAuditLogItemDto[];
}

export interface SuperadminSecurityAuditLogsRagResponseDto {
  readonly format: 'rag';
  readonly module: 'superadmin-security-audit-logs';
  readonly document: string;
}

export class SuperadminSecurityAuditLogsQueryDto extends PaginationQueryDto {}
