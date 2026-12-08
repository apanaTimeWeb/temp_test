// RESPONSIBILITY: Parameterized SQL repository for manager CRM enquiries and follow-ups.
// FLOW: Service -> Repository -> TenantDB
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  ManagerEnquiryDomain,
  ManagerEnquiryFollowUpDomain,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';
import { ManagerMembersEnquiriesNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { ManagerMembersEnquiriesRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-base.repository.js';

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
  by_staff_name: string | null;
  remark: string;
}

/**
 * [Scope: TENANT_DB] manager-members-enquiries.repository implementation.
 */
@Injectable()
export class ManagerMembersEnquiriesRepository extends ManagerMembersEnquiriesRepositoryBase {

  async createEnquiry(
    manager: EntityManager,
    gymId: string,
    dto: CreateManagerEnquiryDto,
  ): Promise<ManagerEnquiryDomain> {
    const id = randomUUID();
    const today = new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.admin_enquiries (
        id, gym_id, branch_id, name, phone, preferred_shift, source, handled_by, status, notes, enquiry_date
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 'NEW', $9, $10::date)`,
      [
        id,
        gymId,
        dto.branchId,
        dto.name.trim(),
        dto.phone.trim(),
        dto.preferredShift?.trim() ?? null,
        dto.source?.trim() ?? 'Walk-In',
        dto.handledBy?.trim() ?? 'Manager',
        dto.notes?.trim() ?? null,
        today,
      ],
    );

    return this.getEnquiryById(manager, gymId, id);
  }


  async addFollowUp(
    manager: EntityManager,
    gymId: string,
    enquiryId: string,
    dto: AddManagerEnquiryFollowUpDto,
  ): Promise<ManagerEnquiryDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_enquiries
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, enquiryId],
    )) as Array<{ id: string; branch_id: string; status: string }>;

    if (!existing[0]) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');

    await manager.query(
      `INSERT INTO public.admin_enquiry_follow_ups (
        id, gym_id, branch_id, enquiry_id, follow_up_date, by_staff_name, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7)`,
      [
        randomUUID(),
        gymId,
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
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [gymId, enquiryId],
      );
    }

    return this.getEnquiryById(manager, gymId, enquiryId);
  }


  async updateStatus(
    manager: EntityManager,
    gymId: string,
    enquiryId: string,
    dto: UpdateManagerEnquiryStatusDto,
  ): Promise<ManagerEnquiryDomain> {
    const updated = (await manager.query(
      `UPDATE public.admin_enquiries
          SET status = $3,
              lost_reason = COALESCE($4, lost_reason),
              updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [gymId, enquiryId, dto.status, dto.reason?.trim() ?? null],
    )) as Array<{ id: string }>;

    if (!updated[0]) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');
    return this.getEnquiryById(manager, gymId, enquiryId);
  }
}
