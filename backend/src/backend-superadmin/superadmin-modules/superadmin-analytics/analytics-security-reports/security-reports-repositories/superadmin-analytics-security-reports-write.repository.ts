// RESPONSIBILITY: Transactional PostgreSQL write repository for append-only export audit logs and canonical outbox events (Rule 7, Rule 38, Rule 49).
// FLOW: SuperadminAnalyticsSecurityReportsService.exportReport -> SuperadminAnalyticsSecurityReportsWriteRepository -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_AUDIT_OPERATIONS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENTS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import {
  isUuidV4,
  normalizeAuditIpAddress,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-domain/superadmin-analytics-security-reports-calculations.domain.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';

import type { DataSource } from 'typeorm';

import type {
  SecurityExportAuditInput,
  SecurityExportAuditResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

/**
 * Transactional write repository for security analytics export auditability.
 * Intent: Persist append-only `audit_logs` entry and canonical `ANALYTICS.SECURITY_REPORT.EXPORTED` outbox event atomically.
 * Edge Cases: Fails fast if DataSource is uninitialized or lacks transaction support; validates UUIDv4 and inet values safely.
 * Side Effects: Inserts one row into `public.audit_logs` and one row into `public.outbox_events`.
 * AI Notes: Never leaks raw driver error text in thrown exceptions.
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsWriteRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized || typeof this.dataSource.transaction !== 'function') {
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.EXPORT_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.DB_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.EXPORT_FAILED,
      );
    }
    return this.dataSource;
  }

  /**
   * @description Atomically records export audit trail and canonical outbox event in a single READ COMMITTED transaction.
   * @param input - Verified actor metadata, optional tenant scope, format, and exported row counts.
   * @returns Promise resolving to created audit/outbox/event identifiers.
   */
  async recordExportAudit(input: SecurityExportAuditInput): Promise<SecurityExportAuditResult> {
    const ds = this.assertReady();
    const auditId = randomUUID();
    const outboxId = randomUUID();
    const eventId = randomUUID();
    const requestId = isUuidV4(input.requestId) ? input.requestId.toLowerCase() : randomUUID();
    const candidateActorId = isUuidV4(input.actorId) ? input.actorId.toLowerCase() : null;
    const candidateLibraryId = isUuidV4(input.libraryId) ? input.libraryId.toLowerCase() : null;
    const aggregateId = candidateLibraryId ?? requestId;
    const normalizedIp = normalizeAuditIpAddress(input.ipAddress);

    try {
      await ds.transaction('READ COMMITTED', async (manager) => {
        const actorRows = candidateActorId
          ? ((await manager.query(
              `SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
              [candidateActorId],
            )) as Array<{ id: string }>)
          : [];
        const verifiedActorId = actorRows[0]?.id ?? null;

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id, ip_address
           )
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', $5, $6, $7, $8, $9, $10::inet)`,
          [
            auditId,
            verifiedActorId,
            input.actorRole ?? null,
            SUPERADMIN_ANALYTICS_SECURITY_REPORTS_AUDIT_OPERATIONS.EXPORTED,
            SUPERADMIN_ANALYTICS_SECURITY_REPORTS_AUDIT_OPERATIONS.RESOURCE_TYPE,
            input.format,
            requestId,
            `Exported ${input.recordCount} of ${input.totalMatchedCount} security analytics records (${input.format})`,
            candidateLibraryId,
            normalizedIp,
          ],
        );

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES ($1, $2, $3, $4, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [
            outboxId,
            eventId,
            SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENTS.EXPORTED,
            aggregateId,
            JSON.stringify({
              actorId: verifiedActorId ?? input.actorId,
              actorRole: input.actorRole ?? null,
              requestId,
              libraryId: candidateLibraryId,
              format: input.format,
              recordCount: input.recordCount,
              totalMatchedCount: input.totalMatchedCount,
              exportedAt: new Date().toISOString(),
            }),
          ],
        );
      });

      return {
        auditId,
        outboxId,
        eventId,
        eventType: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENTS.EXPORTED,
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsSecurityReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.EXPORT_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.EXPORT_AUDIT_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.EXPORT_FAILED,
      );
    }
  }
}
