// RESPONSIBILITY: Parameterized SQL repository for manager lockers management (allotment, release, lost-key reporting).
// FLOW: ManagerLockersManagementService -> ManagerLockersManagementRepository -> PostgreSQL (admin_lockers, admin_members, manager_fines)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementNotFoundException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { ManagerLockersManagementRepositoryBase } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerLockerCellStatus,
  ManagerLockerItemDomain,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  AllotManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';

interface LockerRow {
  uuid: string;
  locker_code: string;
  status: string;
  student_name: string | null;
  smart_id: string | null;
  seat_number: string | null;
  key_number: string | null;
  allotted_date: string | null;
  expiry_date: string | null;
  lost_key_reported: boolean;
  lost_key_fine_minor: string;
}

/**
 * [Scope: TENANT_DB] manager-lockers-management.repository implementation.
 */
@Injectable()
export class ManagerLockersManagementRepository extends ManagerLockersManagementRepositoryBase {

  async releaseLocker(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
  ): Promise<ManagerLockerItemDomain> {
    const lockerRows = (await manager.query(
      `SELECT id, branch_id, allotted_member_id FROM public.admin_lockers
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, lockerId],
    )) as Array<{ id: string; branch_id: string; allotted_member_id: string | null }>;

    const locker = lockerRows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');

    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'AVAILABLE',
              allotted_member_id = NULL,
              allotted_date = NULL,
              expiry_date = NULL,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, lockerId],
    );

    if (locker.allotted_member_id) {
      await manager.query(
        `UPDATE public.admin_members SET locker_id = NULL, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, locker.allotted_member_id],
      );
    }

    const list = await this.listLockers(manager, libraryId, { branchId: locker.branch_id });
    const updated = list.find((l) => l.uuid === lockerId);
    if (!updated) throw new ManagerLockersManagementNotFoundException('Locker not found');
    return updated;
  }


  async reportLostKey(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
    dto: ReportLostLockerKeyDto,
  ): Promise<ManagerLockerItemDomain> {
    const lockerRows = (await manager.query(
      `SELECT id, branch_id, allotted_member_id FROM public.admin_lockers
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, lockerId],
    )) as Array<{ id: string; branch_id: string; allotted_member_id: string | null }>;

    const locker = lockerRows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');

    await manager.query(
      `UPDATE public.admin_lockers
          SET lost_key_reported = true,
              lost_key_fine_minor = $3::bigint,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, lockerId, dto.fineMinor],
    );

    if (locker.allotted_member_id && dto.fineMinor > 0) {
      const today = new Date().toISOString().slice(0, 10);
      await manager.query(
        `INSERT INTO public.manager_fines (
          id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor, currency, days_overdue, due_date, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY', $5::bigint, 0, 'INR', 0, $6::date, 'UNPAID')`,
        [randomUUID(), libraryId, locker.branch_id, locker.allotted_member_id, dto.fineMinor, today],
      );
    }

    const list = await this.listLockers(manager, libraryId, { branchId: locker.branch_id });
    const updated = list.find((l) => l.uuid === lockerId);
    if (!updated) throw new ManagerLockersManagementNotFoundException('Locker not found');
    return updated;
  }
}
