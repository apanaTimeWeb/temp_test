// RESPONSIBILITY: Write repository for TENANT_DB admin_branch_settings (Rule 7, 99).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '../branches-domain/admin-settings-branches.domain.ts';
import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '../branches-mappers/admin-settings-branches.mapper.ts';
import type { UpsertBranchSettingInput } from '../branches-types/admin-settings-branches.types.ts';

@Injectable()
export class AdminSettingsBranchesWriteRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /**
   * [Scope: TENANT_DB] Upserts branch operational settings.
   */
  async upsertBranchSetting(manager: EntityManager, input: UpsertBranchSettingInput): Promise<AdminSettingsBranchDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_branch_settings
        (id, gym_id, branch_id, working_hours, weekly_holiday, qr_check_in_enabled, seat_auto_release_days, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, 0)
       ON CONFLICT (gym_id, branch_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         working_hours = EXCLUDED.working_hours,
         weekly_holiday = EXCLUDED.weekly_holiday,
         qr_check_in_enabled = EXCLUDED.qr_check_in_enabled,
         seat_auto_release_days = EXCLUDED.seat_auto_release_days,
         revision = admin_branch_settings.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
                 working_hours, weekly_holiday, qr_check_in_enabled, seat_auto_release_days, updated_at`,
      [
        randomUUID(),
        input.gymId,
        input.branchId,
        input.workingHours,
        input.weeklyHoliday,
        input.qrCheckInEnabled,
        input.seatAutoReleaseDays,
      ],
    )) as AdminSettingsBranchDbRow[];

    if (!rows[0]) {
      throw new Error('BRANCH_SETTING_UPSERT_EMPTY_RESULT');
    }
    return this.mapper.toDomain(rows[0]);
  }
}
