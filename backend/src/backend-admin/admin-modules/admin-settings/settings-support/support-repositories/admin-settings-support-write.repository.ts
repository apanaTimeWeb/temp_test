// RESPONSIBILITY: Write repository for TENANT_DB admin_support_tickets (Rule 7, 99).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportWriteRepository -> PostgreSQL (admin_support_tickets)

import { randomInt, randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminSettingsSupportMapper,
  type AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

@Injectable()
export class AdminSettingsSupportWriteRepository {
  constructor(private readonly mapper: AdminSettingsSupportMapper) {}

  /**
   * [Scope: TENANT_DB] Creates a new support ticket for escalation to Superadmin.
   */
  async createTicket(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      category: string;
      subject: string;
      description: string;
      priority: string;
    },
  ): Promise<AdminSettingsSupportTicketDomain> {
    const ticketCode = `SUP-${randomInt(10000, 99999)}`;
    const normalizedPriority = input.priority.toUpperCase() === 'CRITICAL' ? 'URGENT' : input.priority.toUpperCase();
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_support_tickets
        (id, library_id, branch_id, ticket_code, category, subject, description, priority, status, replies_count)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 'OPEN', 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 ticket_code, category, subject, description, priority, status, replies_count,
                 superadmin_ticket_id::text AS superadmin_ticket_id, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        ticketCode,
        input.category,
        input.subject,
        input.description,
        normalizedPriority,
      ],
    )) as AdminSupportTicketDbRow[];

    if (!rows[0]) {
      throw new InternalServerErrorException('SUPPORT_TICKET_INSERT_EMPTY_RESULT');
    }
    return this.mapper.toDomain(rows[0]);
  }
}
