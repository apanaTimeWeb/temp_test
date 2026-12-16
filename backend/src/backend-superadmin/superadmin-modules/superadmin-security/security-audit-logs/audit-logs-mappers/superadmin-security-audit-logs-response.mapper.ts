// RESPONSIBILITY: Pure mapping for security-audit-logs (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminSecurityAuditLogsService -> superadmin-security-audit-logs-response.mapper.ts -> mapped output

import type {
  SuperadminSecurityAuditLogItemDto,
  SuperadminSecurityAuditLogsJsonResponseDto,
  SuperadminSecurityAuditLogsPaginationMetaDto,
  SuperadminSecurityAuditLogsRagResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';

export function mapSecurityAuditLogsResponse(
  logs: readonly SuperadminSecurityAuditLogItemDto[],
  format?: 'json' | 'rag',
  totalOverride?: number,
  meta?: SuperadminSecurityAuditLogsPaginationMetaDto,
): SuperadminSecurityAuditLogsJsonResponseDto | SuperadminSecurityAuditLogsRagResponseDto {
  if (format === 'rag') {
    const lines = [
      '# Superadmin Security Audit Logs',
      ...logs.map(
        (l) => `- [${l.occurredAt}] ${l.actorId} -> ${l.operation} (${l.resourceType}:${l.resourceId})`,
      ),
    ];
    return {
      format: 'rag',
      module: 'superadmin-security-audit-logs',
      document: lines.join('\n'),
    };
  }
  return { total: totalOverride ?? logs.length, items: logs, ...(meta ? { meta } : {}) };
}
