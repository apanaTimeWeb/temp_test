// RESPONSIBILITY: Pure mapper for admin_support_tickets (Rule 89).
// FLOW: AdminSettingsSupportReadRepository | AdminSettingsSupportWriteRepository -> AdminSettingsSupportMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

export interface AdminSupportTicketDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly ticket_code: string;
  readonly category: string;
  readonly subject: string;
  readonly description: string;
  readonly priority: string;
  readonly status: string;
  readonly replies_count: number;
  readonly superadmin_ticket_id: string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminSettingsSupportMapper {
  toDomain(row: AdminSupportTicketDbRow): AdminSettingsSupportTicketDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ticketCode: row.ticket_code,
      category: row.category,
      subject: row.subject,
      description: row.description,
      priority: row.priority,
      status: row.status,
      repliesCount: Number(row.replies_count ?? 0),
      superadminTicketId: row.superadmin_ticket_id,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
