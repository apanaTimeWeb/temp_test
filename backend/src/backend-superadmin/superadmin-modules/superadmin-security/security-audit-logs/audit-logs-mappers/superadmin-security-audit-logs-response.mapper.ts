import type {
  SuperadminSecurityAuditLogItemDto,
  SuperadminSecurityAuditLogsJsonResponseDto,
  SuperadminSecurityAuditLogsRagResponseDto,
} from '../audit-logs-dto/superadmin-security-audit-logs-query.dto.ts';

export function mapSecurityAuditLogsResponse(
  logs: readonly SuperadminSecurityAuditLogItemDto[],
  format?: 'json' | 'rag',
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
  return { total: logs.length, items: logs };
}
