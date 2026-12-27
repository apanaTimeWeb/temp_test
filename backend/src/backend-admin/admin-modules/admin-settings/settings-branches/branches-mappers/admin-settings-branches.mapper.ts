// RESPONSIBILITY: Pure mapper for admin_branch_settings (Rule 89).
// FLOW: AdminSettingsBranchesReadRepository | AdminSettingsBranchesService | AdminSettingsBranchesWriteRepository -> AdminSettingsBranchesMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminSettingsBranchDomain } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-domain/admin-settings-branches.domain.js';
import type { AdminSettingsBranchResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';

export interface AdminSettingsBranchDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly name?: string | null;
  readonly code?: string | null;
  readonly city?: string | null;
  readonly address?: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly manager_name: string | null;
  readonly timing_label: string | null;
  readonly total_capacity: number;
  readonly active_seat_count?: number;
  readonly locker_capacity?: number;
  readonly active_locker_count?: number;
  readonly status: 'ACTIVE' | 'INACTIVE';
  readonly updated_at: Date | string;
}

@Injectable()
export class AdminSettingsBranchesMapper {
  toDomain(row: AdminSettingsBranchDbRow): AdminSettingsBranchDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ...(row.name != null ? { name: row.name } : {}),
      ...(row.code != null ? { code: row.code } : {}),
      ...(row.city !== undefined ? { city: row.city } : {}),
      ...(row.address !== undefined ? { address: row.address } : {}),
      ...(row.phone !== undefined ? { phone: row.phone } : {}),
      ...(row.email !== undefined ? { email: row.email } : {}),
      manager: row.manager_name ?? '',
      timing: row.timing_label ?? '',
      managerName: row.manager_name,
      timingLabel: row.timing_label,
      totalCapacity: Number(row.total_capacity ?? 0),
      ...(row.active_seat_count !== undefined ? { activeSeatCount: Number(row.active_seat_count) } : {}),
      lockerCapacity: Number(row.locker_capacity ?? 0),
      ...(row.active_locker_count !== undefined ? { activeLockerCount: Number(row.active_locker_count) } : {}),
      status: row.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  toResponseDto(domain: AdminSettingsBranchDomain): AdminSettingsBranchResponseDto {
    return { ...domain };
  }
}
