// RESPONSIBILITY: Persists transactional export audit_logs and outbox_events for analytics-platform-reports (Rule 7, Rule 8 A.1, Rule 30).
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsWriteRepository -> PostgreSQL (audit_logs + outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EVENTS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import {
  isUuidV4,
  normalizeAuditIpAddress,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';
import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';

import type { PlatformReportExportAuditInput } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';
import type { DataSource } from 'typeorm';

/**
 * Transactional PostgreSQL write repository for platform analytics export auditing.
 * AI Notes: Emits canonical SCREAMING_SNAKE_CASE event `ANALYTICS.PLATFORM_REPORT.EXPORTED` (Rule 50); sanitizes all errors.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsWriteRepository {
  private readonly logger = new Logger(SuperadminAnalyticsPlatformReportsWriteRepository.name);

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized || typeof this.dataSource.transaction !== 'function') {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.EXPORT_AUDIT_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.DB_NOT_INITIALIZED,
      );
    }
    return this.dataSource;
  }

  /**
   * @description Atomically records an export audit log entry and transactional outbox event.
   */
  async recordExportAudit(input: PlatformReportExportAuditInput): Promise<void> {
    const ds = this.assertReady();
    const auditId = randomUUID();
    const outboxId = randomUUID();
    const eventId = randomUUID();
    const requestId = isUuidV4(input.requestId) ? input.requestId.toLowerCase() : randomUUID();
    const candidateActorId = isUuidV4(input.actorId) ? input.actorId.toLowerCase() : null;
    const candidateLibraryId = isUuidV4(input.libraryId) ? input.libraryId.toLowerCase() : null;
    const aggregateId = candidateLibraryId ?? requestId;
    const safeIp = normalizeAuditIpAddress(input.ipAddress);

    try {
      await ds.transaction('READ COMMITTED', async (manager) => {
        const actorRows = candidateActorId
          ? ((await manager.query(
              `SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
              [candidateActorId],
            )) as Array<{ id: string }>)
          : [];
        const verifiedActorId = actorRows[0]?.id ?? null;

        const libRows = candidateLibraryId
          ? ((await manager.query(
              `SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1`,
              [candidateLibraryId],
            )) as Array<{ id: string }>)
          : [];
        const verifiedLibraryId = libRows[0]?.id ?? null;

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, reason, library_id, ip_address
           )
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'analytics_platform_report', $5, $6, $7, $8, $9::inet)`,
          [
            auditId,
            verifiedActorId,
            input.actorRole ?? null,
            'ANALYTICS_PLATFORM_REPORT_EXPORTED',
            input.format,
            requestId,
            input.reason ?? `Exported ${input.recordCount} platform analytics records (${input.format})`,
            verifiedLibraryId,
            safeIp,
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
            SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EVENTS.EXPORTED,
            aggregateId,
            JSON.stringify({
              eventId,
              eventName: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EVENTS.EXPORTED,
              eventVersion: 1,
              actorId: verifiedActorId ?? input.actorId,
              libraryId: candidateLibraryId,
              format: input.format,
              recordCount: input.recordCount,
              totalCount: input.totalCount ?? input.recordCount,
              correlationId: requestId,
              occurredAt: new Date().toISOString(),
            }),
          ],
        );
      });
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) throw err;
      this.logger.error('Failed to persist platform analytics export audit transaction.');
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.EXPORT_AUDIT_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.EXPORT_AUDIT_FAILED,
        'errors.platform_reports.exportAuditFailed',
      );
    }
  }
}
