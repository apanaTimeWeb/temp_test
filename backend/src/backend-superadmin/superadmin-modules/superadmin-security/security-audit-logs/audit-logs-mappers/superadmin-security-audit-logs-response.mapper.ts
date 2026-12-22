// RESPONSIBILITY: Pure mapping for security-audit-logs (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminSecurityAuditLogsService -> superadmin-security-audit-logs-response.mapper.ts -> mapped output

import type {
  SuperadminSecurityAuditLogItemDto,
  SuperadminSecurityAuditLogsJsonResponseDto,
  SuperadminSecurityAuditLogsPaginationMetaDto,
  SuperadminSecurityAuditLogsRagResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';

function sanitizeLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/[\\`*_{}\[\]()#+.!|<>]/g, '\\$&');
}

export function mapSecurityAuditLogsResponse(
  logs: readonly SuperadminSecurityAuditLogItemDto[],
  format?: 'json' | 'rag',
  totalOverride?: number,
  meta?: SuperadminSecurityAuditLogsPaginationMetaDto,
): SuperadminSecurityAuditLogsJsonResponseDto | SuperadminSecurityAuditLogsRagResponseDto {
  if (format === 'rag') {
    const lines = [
      '# Superadmin Security Audit Logs',
      ...(logs.length === 0
        ? ['No security audit logs matched the current filter.']
        : logs.map(
            (l) =>
              `- [${sanitizeLine(l.occurredAt)}] ${sanitizeLine(l.actorId)} -> ${sanitizeLine(l.operation)} (${sanitizeLine(l.resourceType)}:${sanitizeLine(l.resourceId)})`,
          )),
    ];
    return {
      format: 'rag',
      module: 'superadmin-security-audit-logs',
      document: lines.join('\n'),
    };
  }
  return { total: totalOverride ?? logs.length, items: logs, ...(meta ? { meta } : {}) };
}
