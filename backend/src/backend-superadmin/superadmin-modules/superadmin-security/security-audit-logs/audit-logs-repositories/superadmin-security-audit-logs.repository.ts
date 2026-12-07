import { Injectable } from '@nestjs/common';
import type { SuperadminSecurityAuditLogItemDto } from '../audit-logs-dto/superadmin-security-audit-logs-query.dto.ts';

@Injectable()
export class SuperadminSecurityAuditLogsRepository {
  private logs: SuperadminSecurityAuditLogItemDto[] = [];

  seed(items: readonly SuperadminSecurityAuditLogItemDto[]): void {
    this.logs = [...items];
  }

  findAll(): readonly SuperadminSecurityAuditLogItemDto[] {
    return [...this.logs];
  }
}
