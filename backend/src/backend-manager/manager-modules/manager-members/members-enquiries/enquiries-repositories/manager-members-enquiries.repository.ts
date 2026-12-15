// RESPONSIBILITY: Parameterized SQL repository for manager CRM enquiries and follow-ups.
// FLOW: ManagerMembersEnquiriesService -> ManagerMembersEnquiriesRepository -> PostgreSQL (admin_enquiries, admin_enquiry_follow_ups)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerMembersEnquiriesNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { ManagerMembersEnquiriesRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';

/**
 * [Scope: TENANT_DB] manager-members-enquiries.repository implementation.
 */
@Injectable()
export class ManagerMembersEnquiriesRepository extends ManagerMembersEnquiriesRepositoryBase {

  async createEnquiry(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerEnquiryDto,
  ): Promise<ManagerEnquiryDomain> {
    const resolvedBranchId = dto.branchId?.trim() || (await this.getBranchContext(manager, libraryId)).branchId;
    if (!resolvedBranchId) {
      throw new ManagerMembersEnquiriesNotFoundException('No active branch found for enquiry');
    }
    const id = randomUUID();
    const today = new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.admin_enquiries (
        id, library_id, branch_id, name, phone, preferred_shift, source, handled_by, status, notes, enquiry_date
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 'NEW', $9, $10::date)`,
      [
        id,
        libraryId,
        resolvedBranchId,
        dto.name.trim(),
        dto.phone.trim(),
        dto.preferredShift?.trim() ?? null,
        dto.source?.trim() ?? 'Walk-In',
        dto.handledBy?.trim() ?? 'Manager',
        dto.notes?.trim() ?? null,
        today,
      ],
    );

    return this.getEnquiryById(manager, libraryId, id);
  }


  async addFollowUp(
    manager: EntityManager,
    libraryId: string,
    enquiryId: string,
    dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ManagerEnquiryDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, enquiryId],
    )) as Array<{ id: string; branch_id: string; status: string }>;

    if (!existing[0]) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');

    await manager.query(
      `INSERT INTO public.admin_enquiry_follow_ups (
        id, library_id, branch_id, enquiry_id, follow_up_date, by_staff_name, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7)`,
      [
        randomUUID(),
        libraryId,
        existing[0].branch_id,
        enquiryId,
        dto.date.slice(0, 10),
        dto.byStaffName?.trim() || 'Manager',
        dto.remark.trim(),
      ],
    );

    if (existing[0].status === 'NEW') {
      await manager.query(
        `UPDATE public.admin_enquiries SET status = 'FOLLOW_UP', updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, enquiryId],
      );
    }

    return this.getEnquiryById(manager, libraryId, enquiryId);
  }


  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    enquiryId: string,
    dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ManagerEnquiryDomain> {
    const existing = (await manager.query(
      `SELECT id FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, enquiryId],
    )) as Array<{ id: string }>;

    if (!existing[0]) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');

    await manager.query(
      `UPDATE public.admin_enquiries
          SET status = $3,
              lost_reason = COALESCE($4, lost_reason),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, enquiryId, dto.status, dto.reason?.trim() ?? null],
    );

    return this.getEnquiryById(manager, libraryId, enquiryId);
  }

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ branchId: string | null }> {
    const settingsRows = (await manager.query(
      `SELECT branch_id AS "branchId"
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) {
      return { branchId: settingsRows[0].branchId };
    }
    const branchRows = (await manager.query(
      `SELECT id AS "branchId"
         FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return { branchId: branchRows[0]?.branchId ?? null };
  }

  async softDeleteEnquiries(
    manager: EntityManager,
    libraryId: string,
    ids: string[],
  ): Promise<{ deletedIds: string[]; count: number }> {
    const rows = (await manager.query(
      `UPDATE public.admin_enquiries
          SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = ANY($2::uuid[]) AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, ids],
    )) as Array<{ id: string }>;

    if (rows.length > 0) {
      const deletedIds = rows.map((r) => r.id);
      await manager.query(
        `UPDATE public.admin_enquiry_follow_ups
            SET deleted_at = NOW(), updated_at = NOW()
          WHERE library_id = $1::uuid AND enquiry_id = ANY($2::uuid[]) AND deleted_at IS NULL`,
        [libraryId, deletedIds],
      );
      return { deletedIds, count: deletedIds.length };
    }

    return { deletedIds: [], count: 0 };
  }
}
