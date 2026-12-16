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
  ): Promise<{ items: ManagerSupportTicketDomain[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
    const offset = (page - 1) * limit;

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

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_support_tickets WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", ticket_code AS "ticketCode",
        category, subject, description, replies_count AS "repliesCount",
        priority, status, created_at::text AS "createdAt"
       FROM public.admin_support_tickets
      WHERE ${where}
      ORDER BY created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerSupportTicketDomain[];

    return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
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
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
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
    let branchId = dto.branchId?.trim() || null;
    if (!branchId) {
      const settingsRows = (await manager.query(
        `SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branch_id: string }>;
      branchId = settingsRows[0]?.branch_id ?? null;
    }
    if (!branchId) {
      const branchRows = (await manager.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      branchId = branchRows[0]?.id ?? null;
    }
    if (!branchId) {
      throw new ManagerSettingsHelpSupportNotFoundException('No active branch found for support ticket');
    }

    const id = randomUUID();
    const ticketCode = `TKT-${randomUUID().slice(0, 8).toUpperCase()}`;

    await manager.query(
      `INSERT INTO public.admin_support_tickets (
        id, library_id, branch_id, ticket_code, category, subject, description, replies_count, priority, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, 0, $8, 'OPEN')`,
      [
        id,
        libraryId,
        branchId,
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
    query: ManagerHelpSupportQueryDto,
  ): Promise<{ items: ManagerSupportAnnouncementDomain[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
    const offset = (page - 1) * limit;

    const params: unknown[] = [libraryId];
    const branchFilter = query.branchId ? ` AND branch_id = $2::uuid` : '';
    if (query.branchId) params.push(query.branchId);

    const where = `library_id = $1::uuid AND deleted_at IS NULL AND (valid_till IS NULL OR valid_till >= CURRENT_DATE)${branchFilter}`;
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_notices WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT id, title, message, priority, created_at::text AS "createdAt"
         FROM public.admin_notices
        WHERE ${where}
        ORDER BY created_at DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerSupportAnnouncementDomain[];

    return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
  }
}
