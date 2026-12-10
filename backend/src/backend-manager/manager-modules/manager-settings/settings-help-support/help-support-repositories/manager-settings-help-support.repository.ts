// RESPONSIBILITY: Parameterized SQL repository for manager support tickets and announcements (admin_support_tickets + admin_notices).
// FLOW: ManagerSettingsHelpSupportService -> ManagerSettingsHelpSupportRepository -> PostgreSQL (admin_support_tickets, admin_notices)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerSettingsHelpSupportNotFoundException } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type {
  CreateManagerSupportTicketDto,
  ManagerHelpSupportQueryDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';

/**
 * [Scope: TENANT_DB] manager-settings-help-support.repository implementation.
 */
@Injectable()
export class ManagerSettingsHelpSupportRepository {
  async listTickets(
    manager: EntityManager,
    libraryId: string,
    query: ManagerHelpSupportQueryDto,
  ): Promise<ManagerSupportTicketDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND status = $${params.length}`;
    }

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", ticket_code AS "ticketCode",
        category, subject, description, replies_count AS "repliesCount",
        priority, status, created_at::text AS "createdAt"
       FROM public.admin_support_tickets
      WHERE ${where}
      ORDER BY created_at DESC`,
      params,
    )) as ManagerSupportTicketDomain[];

    return rows;
  }

  async getTicketById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerSupportTicketDomain> {
    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", ticket_code AS "ticketCode",
        category, subject, description, replies_count AS "repliesCount",
        priority, status, created_at::text AS "createdAt"
       FROM public.admin_support_tickets
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerSupportTicketDomain[];

    if (!rows[0]) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
    return rows[0];
  }

  async createTicket(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerSupportTicketDto,
  ): Promise<ManagerSupportTicketDomain> {
    const id = randomUUID();
    const ticketCode = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;

    await manager.query(
      `INSERT INTO public.admin_support_tickets (
        id, library_id, branch_id, ticket_code, category, subject, description, replies_count, priority, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, 0, $8, 'OPEN')`,
      [
        id,
        libraryId,
        dto.branchId,
        ticketCode,
        dto.category.trim(),
        dto.subject.trim(),
        dto.description.trim(),
        dto.priority?.trim().toUpperCase() || 'MEDIUM',
      ],
    );

    return this.getTicketById(manager, libraryId, id);
  }

  async listAnnouncements(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerSupportAnnouncementDomain[]> {
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const rows = (await manager.query(
      `SELECT id, title, message, priority, created_at::text AS "createdAt"
         FROM public.admin_notices
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND (valid_till IS NULL OR valid_till >= CURRENT_DATE)${branchFilter}
        ORDER BY created_at DESC
        LIMIT 20`,
      params,
    )) as ManagerSupportAnnouncementDomain[];

    return rows;
  }
}
