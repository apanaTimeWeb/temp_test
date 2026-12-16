// RESPONSIBILITY: Parameterized SQL repository for manager CRM enquiries and follow-ups.
// FLOW: ManagerMembersEnquiriesRepository -> ManagerMembersEnquiriesRepositoryBase -> PostgreSQL (admin_enquiries, admin_enquiry_follow_ups)

import { ManagerMembersEnquiriesNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerEnquiryDomain,
  ManagerEnquiryFollowUpDomain,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';

interface EnquiryRow {
  id: string;
  branch_id: string;
  name: string;
  phone: string;
  preferred_shift: string | null;
  source: string | null;
  handled_by: string | null;
  status: string;
  lost_reason: string | null;
  notes: string | null;
  enquiry_date: string | null;
  converted_member_id: string | null;
  created_at: string;
}

interface FollowUpRow {
  id: string;
  enquiry_id: string;
  follow_up_date: string;
  time_label: string;
  by_staff_name: string | null;
  remark: string;
}

/**
 * [Scope: TENANT_DB] manager-members-enquiries-base.repository implementation.
 */
export abstract class ManagerMembersEnquiriesRepositoryBase {
  protected mapEnquiry(row: EnquiryRow, followUps: ManagerEnquiryFollowUpDomain[]): ManagerEnquiryDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      name: row.name,
      phone: row.phone,
      preferredShift: row.preferred_shift,
      source: row.source,
      handledBy: row.handled_by,
      status: row.status,
      lostReason: row.lost_reason,
      notes: row.notes,
      enquiryDate: row.enquiry_date,
      convertedMemberId: row.converted_member_id,
      createdAt: row.created_at,
      followUps,
    };
  }


  async listEnquiries(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; status?: string; search?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerEnquiryDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND status = $${params.length}`;
    }
    if (filters.search?.trim()) {
      params.push(`%${filters.search.trim()}%`);
      where += ` AND (name ILIKE $${params.length} OR phone ILIKE $${params.length})`;
    }

    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_enquiries
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const total = countRows[0]?.total ?? 0;

    const rows = (await manager.query(
      `SELECT id, branch_id, name, phone, preferred_shift, source, handled_by,
              status, lost_reason, notes, enquiry_date::text, converted_member_id, created_at::text
         FROM public.admin_enquiries
        WHERE ${where}
        ORDER BY created_at DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as EnquiryRow[];

    if (rows.length === 0) return { items: [], total, page, limit };

    const enquiryIds = rows.map((r) => r.id);
    const fuRows = (await manager.query(
      `SELECT id, enquiry_id, follow_up_date::text,
              COALESCE(TO_CHAR(created_at, 'HH12:MI AM'), '—') AS time_label,
              by_staff_name, remark
         FROM public.admin_enquiry_follow_ups
        WHERE library_id = $1::uuid AND enquiry_id = ANY($2::uuid[]) AND deleted_at IS NULL
        ORDER BY follow_up_date DESC, created_at DESC`,
      [libraryId, enquiryIds],
    )) as FollowUpRow[];

    const byEnquiry = new Map<string, ManagerEnquiryFollowUpDomain[]>();
    for (const fu of fuRows) {
      const list = byEnquiry.get(fu.enquiry_id) ?? [];
      list.push({
        id: fu.id,
        date: fu.follow_up_date,
        time: fu.time_label || '—',
        by: fu.by_staff_name ?? 'Manager',
        remark: fu.remark,
      });
      byEnquiry.set(fu.enquiry_id, list);
    }

    return {
      items: rows.map((r) => this.mapEnquiry(r, byEnquiry.get(r.id) ?? [])),
      total,
      page,
      limit,
    };
  }


  async getEnquiryById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerEnquiryDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id, name, phone, preferred_shift, source, handled_by,
              status, lost_reason, notes, enquiry_date::text, converted_member_id, created_at::text
         FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, id],
    )) as EnquiryRow[];

    if (!rows[0]) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');

    const fuRows = (await manager.query(
      `SELECT id, enquiry_id, follow_up_date::text,
              COALESCE(TO_CHAR(created_at, 'HH12:MI AM'), '—') AS time_label,
              by_staff_name, remark
         FROM public.admin_enquiry_follow_ups
        WHERE library_id = $1::uuid AND enquiry_id = $2::uuid AND deleted_at IS NULL
        ORDER BY follow_up_date DESC, created_at DESC`,
      [libraryId, id],
    )) as FollowUpRow[];

    return this.mapEnquiry(
      rows[0],
      fuRows.map((fu) => ({
        id: fu.id,
        date: fu.follow_up_date,
        time: fu.time_label || '—',
        by: fu.by_staff_name ?? 'Manager',
        remark: fu.remark,
      })),
    );
  }
}
