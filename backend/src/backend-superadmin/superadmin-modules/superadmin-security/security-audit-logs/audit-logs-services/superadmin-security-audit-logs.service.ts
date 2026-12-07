import { ForbiddenException, Injectable } from '@nestjs/common';

export interface SecurityAuditLogRecord {
  readonly id: string;
  readonly actorId: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly occurredAt: string;
}

@Injectable()
export class SuperadminSecurityAuditLogsService {
  private logs: SecurityAuditLogRecord[] = [];

  seed(items: readonly SecurityAuditLogRecord[]): void {
    this.logs = [...items];
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.audit_logs.view')) {
      throw new ForbiddenException('SECURITY.AUDIT_LOGS.FORBIDDEN');
    }
    if (format === 'rag') {
      const lines = ['# Superadmin Security Audit Logs', ...this.logs.map((l) => `- [${l.occurredAt}] ${l.actorId} -> ${l.operation} (${l.resourceType}:${l.resourceId})`)];
      return { format: 'rag' as const, module: 'superadmin-security-audit-logs' as const, document: lines.join('\n') };
    }
    return { total: this.logs.length, items: this.logs };
  }
}
