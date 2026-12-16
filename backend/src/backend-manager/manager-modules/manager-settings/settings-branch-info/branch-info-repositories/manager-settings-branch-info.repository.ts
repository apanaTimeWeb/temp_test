// RESPONSIBILITY: Parameterized SQL repository for manager branch info (admin_branch_settings + branches).
// FLOW: ManagerSettingsBranchInfoService -> ManagerSettingsBranchInfoRepository -> PostgreSQL (admin_branch_settings, branches)

import { Injectable } from '@nestjs/common';

import { ManagerSettingsBranchInfoNotFoundException } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerBranchInfoDomain } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';

/**
 * [Scope: TENANT_DB] manager-settings-branch-info.repository implementation.
 */
@Injectable()
export class ManagerSettingsBranchInfoRepository {
  async getBranchInfo(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerBranchInfoDomain> {
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND bs.branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const rows = (await manager.query(
      `SELECT
        bs.id, bs.branch_id AS "branchId", b.name AS "branchName", b.code AS "branchCode",
        b.city, b.address, b.phone, b.email, b.logo_url AS "libraryLogo",
        bs.manager_name AS "managerName", bs.timing_label AS "timingLabel",
        COALESCE(NULLIF(bs.timing_label, ''), b.working_hours) AS "workingHours",
        COALESCE(NULLIF(bs.total_capacity, 0), b.capacity, 0) AS "totalCapacity",
        bs.total_floors AS "totalFloors",
        b.shifts_count AS "shiftsCount",
        COALESCE(NULLIF(bs.establishment_date, ''), b.opening_date::text) AS "establishmentDate",
        COALESCE(bs.created_at, b.created_at)::date::text AS "profileCreatedDate",
        GREATEST(bs.updated_at, b.updated_at)::date::text AS "lastUpdatedDate",
        bs.library_type AS "libraryType", bs.support_phone AS "supportPhone",
        bs.support_email AS "supportEmail", bs.wifi_ssid AS "wifiSsid",
        bs.wifi_password AS "wifiPassword", bs.wifi_security AS "wifiSecurity",
        bs.wifi_frequency AS "wifiFrequency", bs.wifi_instructions AS "wifiInstructions",
        bs.status
       FROM public.admin_branch_settings bs
       JOIN public.branches b ON b.id = bs.branch_id AND b.library_id = bs.library_id AND b.deleted_at IS NULL
      WHERE bs.library_id = $1::uuid AND bs.deleted_at IS NULL${branchFilter}
      ORDER BY bs.created_at ASC
      LIMIT 1`,
      params,
    )) as ManagerBranchInfoDomain[];

    if (!rows[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');
    return rows[0];
  }

  async updateBranchInfo(
    manager: EntityManager,
    libraryId: string,
    dto: UpdateManagerBranchInfoDto,
  ): Promise<ManagerBranchInfoDomain> {
    const lookupParams: unknown[] = dto.branchId ? [libraryId, dto.branchId] : [libraryId];
    const branchClause = dto.branchId ? ' AND branch_id = $2::uuid' : '';
    const existing = (await manager.query(
      `SELECT id, branch_id
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid${branchClause} AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1
        FOR UPDATE`,
      lookupParams,
    )) as Array<{ id: string; branch_id: string }>;
    const targetBranchId = existing[0]?.branch_id;
    if (!targetBranchId) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');

    const updatedRaw = await manager.query(
      `UPDATE public.admin_branch_settings
          SET timing_label = COALESCE($3, timing_label),
              support_phone = COALESCE($4, support_phone),
              support_email = COALESCE($5, support_email),
              wifi_ssid = COALESCE($6, wifi_ssid),
              wifi_password = COALESCE($7, wifi_password),
              wifi_security = COALESCE($8, wifi_security),
              wifi_frequency = COALESCE($9, wifi_frequency),
              wifi_instructions = COALESCE($10, wifi_instructions),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [
        libraryId,
        targetBranchId,
        dto.timingLabel?.trim() ?? null,
        dto.supportPhone?.trim() ?? null,
        dto.supportEmail?.trim() ?? null,
        dto.wifiSsid?.trim() ?? null,
        dto.wifiPassword?.trim() ?? null,
        dto.wifiSecurity?.trim() ?? null,
        dto.wifiFrequency?.trim() ?? null,
        dto.wifiInstructions?.trim() ?? null,
      ],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ id: string }>;

    if (!updated[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');
    return this.getBranchInfo(manager, libraryId, targetBranchId);
  }
}
