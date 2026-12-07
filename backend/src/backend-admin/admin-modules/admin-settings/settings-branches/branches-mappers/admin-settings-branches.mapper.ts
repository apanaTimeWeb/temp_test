// RESPONSIBILITY: Pure mapper for admin_branch_settings (Rule 89).
import { Injectable } from '@nestjs/common';
import type { AdminSettingsBranchDomain } from '../branches-domain/admin-settings-branches.domain.ts';
import type { AdminSettingsBranchResponseDto } from '../branches-dto/admin-settings-branches.dto.ts';

export interface AdminSettingsBranchDbRow {
  readonly id: string;
  readonly gym_id: string;
  readonly branch_id: string;
  readonly manager_name: string | null;
  readonly timing_label: string | null;
  readonly total_capacity: number;
  readonly status: 'ACTIVE' | 'INACTIVE';
  readonly updated_at: Date | string;
}

@Injectable()
export class AdminSettingsBranchesMapper {
  toDomain(row: AdminSettingsBranchDbRow): AdminSettingsBranchDomain {
    return {
      id: row.id,
      gymId: row.gym_id,
      branchId: row.branch_id,
      managerName: row.manager_name,
      timingLabel: row.timing_label,
      totalCapacity: Number(row.total_capacity ?? 0),
      status: row.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  toResponseDto(domain: AdminSettingsBranchDomain): AdminSettingsBranchResponseDto {
    return { ...domain };
  }
}
