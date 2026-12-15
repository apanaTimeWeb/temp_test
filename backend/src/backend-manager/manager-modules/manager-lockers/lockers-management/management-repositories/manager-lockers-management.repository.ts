// RESPONSIBILITY: Parameterized SQL repository for manager lockers management (allotment, release, lost-key reporting).
// FLOW: ManagerLockersManagementService -> ManagerLockersManagementRepository -> PostgreSQL (admin_lockers, admin_members, manager_fines)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerLockersManagementNotFoundException } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { ManagerLockersManagementRepositoryBase } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type { ReportLostLockerKeyDto } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';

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
          SET status = 'FREE',
              allotted_member_id = NULL,
              allotted_date = NULL,
              expiry_date = NULL,
              lost_key_reported = false,
              lost_key_fine_minor = 0,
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

    return this.getById(manager, libraryId, lockerId);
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
              ${dto.vacateNow ? "status = 'MAINTENANCE', allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL," : ''}
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, lockerId, dto.fineMinor],
    );

    if (locker.allotted_member_id && dto.vacateNow) {
      await manager.query(
        `UPDATE public.admin_members SET locker_id = NULL, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, locker.allotted_member_id],
      );
    }

    if (locker.allotted_member_id && dto.deductFromDeposit && dto.fineMinor > 0) {
      await manager.query(
        `UPDATE public.admin_security_deposits
            SET deduction_amount_minor = deduction_amount_minor + $3::bigint,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'HELD' AND deleted_at IS NULL`,
        [libraryId, locker.allotted_member_id, dto.fineMinor],
      );
    }

    if (locker.allotted_member_id && dto.fineMinor > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const fineStatus = dto.deductFromDeposit ? 'PAID' : 'UNPAID';
      await manager.query(
        `INSERT INTO public.manager_fines (
          id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor, currency, days_overdue, due_date, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY', $5::bigint, 0, 'INR', 0, $6::date, $7)`,
        [randomUUID(), libraryId, locker.branch_id, locker.allotted_member_id, dto.fineMinor, today, fineStatus],
      );
    }

    return this.getById(manager, libraryId, lockerId);
  }
}
