// RESPONSIBILITY: Business logic, RBAC, and Zod input validation for superadmin-security-threats.
// FLOW: threats-controllers -> SuperadminSecurityThreatsService -> ThreatsRepositoryPort -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';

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

const VIEW_PERMISSIONS = ['superadmin.security.threats.view', '*'] as const;
const WRITE_PERMISSIONS = [
  'superadmin.security.threats.create',
  'superadmin.security.threats.manage',
  '*',
] as const;

const ListSecurityThreatsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  severity: z.enum(['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('ALL'),
  status: z.enum(['ALL', 'OPEN', 'MITIGATED']).default('ALL'),
  search: z.string().trim().max(120).default(''),
});

const ReportThreatInputSchema = z.object({
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  sourceIp: z
    .string()
    .trim()
    .refine((value) => isIP(value) !== 0, {
      message: 'sourceIp must be a valid IPv4 or IPv6 address.',
    }),
  description: z.string().trim().min(3, 'description must be between 3 and 500 characters.').max(500),
  targetEmail: z.string().trim().max(160).optional(),
  reason: z.string().trim().max(120).optional(),
});

const ThreatIdSchema = z.string().trim().min(1, 'Threat ID is required.').max(128);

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
    this.assertAuthorized(actor, VIEW_PERMISSIONS);

    const parsed = ListSecurityThreatsQuerySchema.safeParse({
      page: rawQuery.page ?? 1,
      limit: rawQuery.limit ?? 25,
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
      );
    }

    return this.repository.findPageAsync(parsed.data);
  }

  async report(
    actor: ThreatsActor,
    input: {
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      sourceIp: string;
      description: string;
      targetEmail?: string;
      reason?: string;
    },
  ): Promise<SecurityThreatRecord> {
    this.assertAuthorized(actor, WRITE_PERMISSIONS);

    const parsed = ReportThreatInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid security threat payload.',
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
    this.assertAuthorized(actor, WRITE_PERMISSIONS);

    const parsedId = ThreatIdSchema.safeParse(rawId);
    if (!parsedId.success) {
      throw new SuperadminSecurityThreatsValidationException(
        'SECURITY.THREATS.INVALID_ID',
        parsedId.error.issues[0]?.message ?? 'Invalid security threat ID.',
      );
    }

    const updated = await this.repository.updateStatusAsync(
      parsedId.data,
      'MITIGATED',
      this.toAuditMeta(actor),
    );
    if (!updated) {
      throw new SuperadminSecurityThreatsNotFoundException(
        'SECURITY.THREATS.NOT_FOUND',
        `Security threat '${parsedId.data}' was not found.`,
      );
    }
    return updated;
  }
}
