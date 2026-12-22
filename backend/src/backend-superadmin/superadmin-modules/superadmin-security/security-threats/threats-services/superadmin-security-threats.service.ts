// RESPONSIBILITY: Business logic, RBAC, and Zod input validation for superadmin-security-threats.
// FLOW: threats-controllers -> SuperadminSecurityThreatsService -> ThreatsRepositoryPort -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { SUPERADMIN_SECURITY_THREATS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-constants.js';
import {
  ListSecurityThreatsQuerySchema,
  ReportThreatInputSchema,
  ThreatIdSchema,
  type ReportThreatInputDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-dto/superadmin-security-threats.dto.js';
import {
  SuperadminSecurityThreatsForbiddenException,
  SuperadminSecurityThreatsNotFoundException,
  SuperadminSecurityThreatsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import type {
  SecurityThreatRecord,
  SecurityThreatStatus,
  SecurityThreatsAuditMeta,
  SecurityThreatsListQuery,
  SecurityThreatsListResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

export interface ThreatsActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface ThreatsRepositoryPort {
  findPageAsync(query: SecurityThreatsListQuery): Promise<SecurityThreatsListResult>;
  findByIdAsync(id: string): Promise<SecurityThreatRecord | null>;
  saveAsync(threat: SecurityThreatRecord, auditMeta: SecurityThreatsAuditMeta): Promise<SecurityThreatRecord>;
  updateStatusAsync(
    id: string,
    status: SecurityThreatStatus,
    auditMeta: SecurityThreatsAuditMeta,
  ): Promise<SecurityThreatRecord | null>;
}

const { PERMISSIONS, PAGINATION } = SUPERADMIN_SECURITY_THREATS_CONSTANTS;

@Injectable()
export class SuperadminSecurityThreatsService {
  constructor(private readonly repository: ThreatsRepositoryPort) {}

  private assertAuthorized(actor: ThreatsActor, requiredPermissions: readonly string[]): void {
    const normalizedRole = String(actor.roleId ?? '').trim().toUpperCase();
    if (normalizedRole === 'SUPERADMIN' || normalizedRole === 'PLATFORM_ADMIN') {
      return;
    }
    const granted = new Set(actor.permissions ?? []);
    if (requiredPermissions.some((permission) => granted.has(permission))) {
      return;
    }
    throw new SuperadminSecurityThreatsForbiddenException(
      'SECURITY.THREATS.FORBIDDEN',
      'Missing required Superadmin security threats permission.',
      'errors.forbidden',
    );
  }

  private toAuditMeta(actor: ThreatsActor): SecurityThreatsAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };
  }

  async list(
    actor: ThreatsActor,
    rawQuery: Record<string, unknown> = {},
  ): Promise<SecurityThreatsListResult> {
    this.assertAuthorized(actor, PERMISSIONS.VIEW);
    const parsed = ListSecurityThreatsQuerySchema.safeParse({
      page: rawQuery.page ?? PAGINATION.DEFAULT_PAGE,
      limit: rawQuery.limit ?? PAGINATION.DEFAULT_LIMIT,
      severity:
        typeof rawQuery.severity === 'string' && rawQuery.severity.trim().length > 0
          ? rawQuery.severity.trim().toUpperCase()
          : 'ALL',
      status:
        typeof rawQuery.status === 'string' && rawQuery.status.trim().length > 0
          ? rawQuery.status.trim().toUpperCase()
          : 'ALL',
      search: typeof rawQuery.search === 'string' ? rawQuery.search : '',
    });
    if (!parsed.success) {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.INVALID_QUERY',
        parsed.error.issues[0]?.message ?? 'Invalid security threats query parameters.',
        'errors.invalid_query',
      );
    }
    return this.repository.findPageAsync(parsed.data);
  }

  async report(actor: ThreatsActor, input: ReportThreatInputDto): Promise<SecurityThreatRecord> {
    this.assertAuthorized(actor, PERMISSIONS.WRITE);
    const parsed = ReportThreatInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid security threat payload.',
        'errors.validation_failed',
      );
    }
    const record: SecurityThreatRecord = {
      id: randomUUID(),
      severity: parsed.data.severity,
      sourceIp: parsed.data.sourceIp,
      description: parsed.data.description,
      status: 'OPEN',
      detectedAt: new Date().toISOString(),
      targetEmail: parsed.data.targetEmail && parsed.data.targetEmail.length > 0 ? parsed.data.targetEmail : null,
      reason: parsed.data.reason && parsed.data.reason.length > 0 ? parsed.data.reason : null,
      mitigatedAt: null,
      mitigatedBy: null,
    };
    return this.repository.saveAsync(record, this.toAuditMeta(actor));
  }

  async mitigate(actor: ThreatsActor, rawId: string): Promise<SecurityThreatRecord> {
    this.assertAuthorized(actor, PERMISSIONS.WRITE);
    const parsedId = ThreatIdSchema.safeParse(rawId);
    if (!parsedId.success) {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.INVALID_ID',
        parsedId.error.issues[0]?.message ?? 'Invalid security threat ID.',
        'errors.invalid_id',
      );
    }
    const updated = await this.repository.updateStatusAsync(parsedId.data, 'MITIGATED', this.toAuditMeta(actor));
    if (!updated) {
      throw new SuperadminSecurityThreatsNotFoundException(
        'SECURITY.THREATS.NOT_FOUND',
        `Security threat '${parsedId.data}' was not found.`,
        'errors.not_found',
      );
    }
    return updated;
  }
}
