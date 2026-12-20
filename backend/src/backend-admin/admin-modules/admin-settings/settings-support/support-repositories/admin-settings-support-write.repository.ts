// RESPONSIBILITY: Write repository for TENANT_DB admin_support_tickets, audit_logs, and outbox_events (Rule 7, 99).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportWriteRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SETTINGS_SUPPORT_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import { AdminSettingsSupportTransactionFailedException } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';
import {
  AdminSettingsSupportMapper,
  type AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import type {
  AdminSettingsSupportAuditInput,
  AdminSettingsSupportOutboxInput,
  CreateSupportTicketInput,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-types/admin-settings-support.types.js';

@Injectable()
export class AdminSettingsSupportWriteRepository {
  constructor(private readonly mapper: AdminSettingsSupportMapper) {}

  /** [Scope: TENANT_DB] Creates a support ticket with explicit PG enum casts matching live schema. */
  async createTicket(manager: EntityManager, input: CreateSupportTicketInput): Promise<AdminSettingsSupportTicketDomain> {
    const ticketCode = `SUP-${randomBytes(3).toString('hex').toUpperCase()}`;
    const upper = input.priority.toUpperCase();
    const normalizedPriority = upper === 'CRITICAL' ? 'URGENT' : upper;
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_support_tickets
        (id, library_id, branch_id, ticket_code, category, subject, description, priority, status, replies_count)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8::text::public.admin_support_tickets_priority_enum, 'OPEN'::public.admin_support_tickets_status_enum, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 ticket_code, category, subject, description, priority::text AS priority, status::text AS status,
                 replies_count, superadmin_ticket_id::text AS superadmin_ticket_id, created_at`,
      [randomUUID(), input.libraryId, input.branchId, ticketCode, input.category, input.subject, input.description, normalizedPriority],
    )) as AdminSupportTicketDbRow[];

    if (!rows[0]) throw new AdminSettingsSupportTransactionFailedException();
    return this.mapper.toDomain(rows[0]);
  }

  /** Writes an audit log record in public.audit_logs within the active transaction. */
  async writeAuditLog(manager: EntityManager, input: AdminSettingsSupportAuditInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, new_value)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'SUPPORT_TICKET', $6, $7::uuid, $8, $9::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.resourceId, input.requestId, input.reason, JSON.stringify(input.newValue),
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, input: AdminSettingsSupportOutboxInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SETTINGS_SUPPORT_EVENT_SCHEMA_VERSION],
    );
  }
}
