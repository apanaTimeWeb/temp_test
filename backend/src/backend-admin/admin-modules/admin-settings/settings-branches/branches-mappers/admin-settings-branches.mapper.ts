// RESPONSIBILITY: Pure mapper for admin_branch_settings (Rule 89).
import { Injectable } from '@nestjs/common';
import type { AdminSettingsBranchDomain } from '../branches-domain/admin-settings-branches.domain.ts';
import type { AdminSettingsBranchResponseDto } from '../branches-dto/admin-settings-branches.dto.ts';

export interface AdminSettingsBranchDbRow {
  readonly id: string;
  readonly gym_id: string;
  readonly branch_id: string;
  readonly working_hours: string;
  readonly weekly_holiday: string;
  readonly qr_check_in_enabled: boolean;
  readonly seat_auto_release_days: number;
  readonly updated_at: Date | string;
}

@Injectable()
export class AdminSettingsBranchesMapper {
  toDomain(row: AdminSettingsBranchDbRow): AdminSettingsBranchDomain {
    return {
      id: row.id,
      gymId: row.gym_id,
      branchId: row.branch_id,
      workingHours: row.working_hours,
      weeklyHoliday: row.weekly_holiday,
      qrCheckInEnabled: Boolean(row.qr_check_in_enabled),
      seatAutoReleaseDays: Number(row.seat_auto_release_days),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  toResponseDto(domain: AdminSettingsBranchDomain): AdminSettingsBranchResponseDto {
    return { ...domain };
  }
}
