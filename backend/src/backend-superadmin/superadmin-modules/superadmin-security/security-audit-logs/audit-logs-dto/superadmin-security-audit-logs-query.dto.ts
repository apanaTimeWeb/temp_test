// RESPONSIBILITY: Superadmin module artifact for superadmin-security-audit-logs-query.dto.ts.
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
