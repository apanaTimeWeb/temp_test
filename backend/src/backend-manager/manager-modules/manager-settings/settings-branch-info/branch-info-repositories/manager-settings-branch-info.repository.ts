// RESPONSIBILITY: Parameterized SQL repository for manager branch info with upsert, public.branches sync, explicit clear, and audit/outbox.
// FLOW: ManagerSettingsBranchInfoService -> ManagerSettingsBranchInfoRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { MANAGER_BRANCH_INFO_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import {
  ManagerSettingsBranchInfoForbiddenException,
  ManagerSettingsBranchInfoNotFoundException,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';
import { ManagerSettingsBranchInfoMapper } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info.mapper.js';
import { writeBranchInfoAuditAndOutbox } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-repositories/manager-settings-branch-info-audit.helper.js';
import {
  assertBranchInfoBelongsToLibrary,
  sanitizeBranchText,
  sanitizeWifiSecret,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerBranchInfoDomain,
  ManagerBranchInfoShiftItem,
  ManagerBranchInfoWifiCredentialsDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import type { ManagerBranchInfoActorContext, ManagerBranchInfoRow } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

/** [Scope: TENANT_DB] Repository for manager branch operational and Wi-Fi settings. */
@Injectable()
export class ManagerSettingsBranchInfoRepository {
  async getBranchInfo(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerBranchInfoDomain> {
    if (branchId) await assertBranchInfoBelongsToLibrary(manager, libraryId, branchId);
    const params: unknown[] = [libraryId, MANAGER_BRANCH_INFO_DEFAULT_TIMEZONE];
    if (branchId) params.push(branchId);
    const rows = (await manager.query(
      `SELECT
        COALESCE(bs.id, b.id) AS id, b.id AS "branchId", b.name AS "branchName", b.code AS "branchCode",
        b.city, COALESCE(NULLIF(bs.address_override, ''), b.address) AS address,
        b.phone AS phone, b.email AS email, b.logo_url AS "libraryLogo",
        COALESCE(NULLIF(BTRIM(bs.manager_name), ''),
          (SELECT st.name FROM public.admin_staff st
            WHERE st.library_id = b.library_id AND st.branch_id = b.id AND st.deleted_at IS NULL AND st.status::text = 'ACTIVE'
            ORDER BY CASE WHEN LOWER(COALESCE(st.role_label, '')) LIKE '%manager%' THEN 0 ELSE 1 END, st.created_at ASC, st.id ASC LIMIT 1)
        ) AS "managerName",
        COALESCE(NULLIF(bs.timing_label, ''), b.working_hours) AS "timingLabel",
        COALESCE(NULLIF(bs.timing_label, ''), b.working_hours) AS "workingHours",
        b.weekly_holidays AS "weeklyHolidays",
        COALESCE(bs.total_capacity, b.capacity, 0) AS "totalCapacity",
        (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = b.library_id AND s.branch_id = b.id AND s.deleted_at IS NULL) AS "liveSeatsCount",
        bs.total_floors AS "totalFloors", b.shifts_count AS "shiftsCount",
        COALESCE(NULLIF(bs.establishment_date, ''), b.opening_date::text) AS "establishmentDate",
        (COALESCE(bs.created_at, b.created_at) AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), $2))::date::text AS "profileCreatedDate",
        (GREATEST(COALESCE(bs.updated_at, b.updated_at), b.updated_at) AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), $2))::date::text AS "lastUpdatedDate",
        COALESCE(NULLIF(BTRIM(l.timezone), ''), $2) AS timezone,
        bs.library_type AS "libraryType", bs.support_phone AS "supportPhone",
        bs.support_email AS "supportEmail", bs.wifi_ssid AS "wifiSsid",
        bs.wifi_password AS "wifiPassword", bs.wifi_security AS "wifiSecurity",
        bs.wifi_frequency AS "wifiFrequency", bs.wifi_instructions AS "wifiInstructions",
        COALESCE(bs.status::text, b.status::text, 'ACTIVE') AS status
       FROM public.branches b
       LEFT JOIN public.admin_branch_settings bs ON bs.branch_id = b.id AND bs.library_id = b.library_id AND bs.deleted_at IS NULL
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
      WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchId ? ' AND b.id = $3::uuid' : ''}
      ORDER BY b.created_at ASC, b.id ASC LIMIT 1`,
      params,
    )) as ManagerBranchInfoRow[];
    if (!rows[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');
    const shiftRows = (await manager.query(
      `SELECT id::text AS id, name, start_time AS "startTime", end_time AS "endTime",
              COALESCE(capacity, 0)::int AS capacity, COALESCE(active, true) AS active
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC, name ASC`,
      [libraryId, rows[0].branchId],
    )) as ManagerBranchInfoShiftItem[];
    return ManagerSettingsBranchInfoMapper.toDomain(rows[0], Array.isArray(shiftRows) ? shiftRows : []);
  }

  async getWifiCredentials(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerBranchInfoWifiCredentialsDomain> {
    if (branchId) await assertBranchInfoBelongsToLibrary(manager, libraryId, branchId);
    const params: unknown[] = [libraryId];
    if (branchId) params.push(branchId);
    const rows = (await manager.query(
      `SELECT b.id AS "branchId", bs.wifi_ssid AS "wifiSsid",
              bs.wifi_password AS "wifiPassword", bs.wifi_security AS "wifiSecurity",
              bs.wifi_frequency AS "wifiFrequency", bs.wifi_instructions AS "wifiInstructions"
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings bs
           ON bs.branch_id = b.id AND bs.library_id = b.library_id AND bs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchId ? ' AND b.id = $2::uuid' : ''}
        ORDER BY b.created_at ASC, b.id ASC LIMIT 1`,
      params,
    )) as Array<Pick<ManagerBranchInfoRow, 'branchId' | 'wifiSsid' | 'wifiPassword' | 'wifiSecurity' | 'wifiFrequency' | 'wifiInstructions'>>;
    if (!rows[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');
    return ManagerSettingsBranchInfoMapper.toWifiCredentials(rows[0]);
  }

  async updateBranchInfo(
    manager: EntityManager,
    libraryId: string,
    dto: UpdateManagerBranchInfoDto,
    scopedBranchId: string | undefined,
    actor: ManagerBranchInfoActorContext,
  ): Promise<ManagerBranchInfoDomain> {
    if (scopedBranchId) await assertBranchInfoBelongsToLibrary(manager, libraryId, scopedBranchId);
    const branchRows = (await manager.query(
      `SELECT id FROM public.branches
        WHERE library_id = $1::uuid${scopedBranchId ? ' AND id = $2::uuid' : ''} AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC LIMIT 1`,
      scopedBranchId ? [libraryId, scopedBranchId] : [libraryId],
    )) as Array<{ id: string }>;
    const targetBranchId = branchRows[0]?.id;
    if (!targetBranchId) throw new ManagerSettingsBranchInfoNotFoundException('Branch not found in library');
    if (scopedBranchId && targetBranchId !== scopedBranchId) {
      throw new ManagerSettingsBranchInfoForbiddenException('Cross-branch update denied');
    }

    const existing = (await manager.query(
      `SELECT id, branch_id, timing_label, wifi_security, revision FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
      [libraryId, targetBranchId],
    )) as Array<{ id: string; branch_id: string; timing_label: string | null; wifi_security: string | null; revision: number }>;
    const prev = existing[0];

    const has = {
      timingLabel: dto.timingLabel !== undefined,
      supportPhone: dto.supportPhone !== undefined,
      supportEmail: dto.supportEmail !== undefined,
      wifiSsid: dto.wifiSsid !== undefined,
      wifiPassword: dto.wifiPassword !== undefined,
      wifiSecurity: dto.wifiSecurity !== undefined,
      wifiFrequency: dto.wifiFrequency !== undefined,
      wifiInstructions: dto.wifiInstructions !== undefined,
    };
    const vals = {
      timingLabel: has.timingLabel ? sanitizeBranchText(dto.timingLabel, 120) : null,
      supportPhone: has.supportPhone ? sanitizeBranchText(dto.supportPhone, 32) : null,
      supportEmail: has.supportEmail ? sanitizeBranchText(dto.supportEmail, 254) : null,
      wifiSsid: has.wifiSsid ? sanitizeBranchText(dto.wifiSsid, 120) : null,
      wifiPassword: has.wifiPassword ? sanitizeWifiSecret(dto.wifiPassword, 120) : null,
      wifiSecurity: has.wifiSecurity ? sanitizeBranchText(dto.wifiSecurity, 32) : null,
      wifiFrequency: has.wifiFrequency ? sanitizeBranchText(dto.wifiFrequency, 80) : null,
      wifiInstructions: has.wifiInstructions ? sanitizeBranchText(dto.wifiInstructions, 500) : null,
    };

    const upsertedRaw = await manager.query(
      `INSERT INTO public.admin_branch_settings (
         id, library_id, branch_id, timing_label, support_phone, support_email,
         wifi_ssid, wifi_password, wifi_security, wifi_frequency, wifi_instructions, status, revision
       ) SELECT $1::uuid, b.library_id, b.id, COALESCE($4, b.working_hours), $5, $6,
                $7, $8, COALESCE($9, 'WPA'), $10, $11,
                CASE WHEN LOWER(COALESCE(b.status::text, 'active')) = 'active' THEN 'ACTIVE'::public.admin_branch_settings_status_enum ELSE 'INACTIVE'::public.admin_branch_settings_status_enum END, 1
           FROM public.branches b WHERE b.library_id = $2::uuid AND b.id = $3::uuid AND b.deleted_at IS NULL
       ON CONFLICT (library_id, branch_id) DO UPDATE SET
         deleted_at = NULL,
         timing_label = CASE WHEN $12::boolean THEN $4 ELSE admin_branch_settings.timing_label END,
         support_phone = CASE WHEN $13::boolean THEN $5 ELSE admin_branch_settings.support_phone END,
         support_email = CASE WHEN $14::boolean THEN $6 ELSE admin_branch_settings.support_email END,
         wifi_ssid = CASE WHEN $15::boolean THEN $7 ELSE admin_branch_settings.wifi_ssid END,
         wifi_password = CASE WHEN $16::boolean THEN $8 ELSE admin_branch_settings.wifi_password END,
         wifi_security = CASE WHEN $17::boolean THEN COALESCE($9, admin_branch_settings.wifi_security) ELSE admin_branch_settings.wifi_security END,
         wifi_frequency = CASE WHEN $18::boolean THEN $10 ELSE admin_branch_settings.wifi_frequency END,
         wifi_instructions = CASE WHEN $19::boolean THEN $11 ELSE admin_branch_settings.wifi_instructions END,
         revision = admin_branch_settings.revision + 1, updated_at = NOW()
       RETURNING id, revision`,
      [
        randomUUID(), libraryId, targetBranchId,
        vals.timingLabel, vals.supportPhone, vals.supportEmail,
        vals.wifiSsid, vals.wifiPassword, vals.wifiSecurity, vals.wifiFrequency, vals.wifiInstructions,
        has.timingLabel, has.supportPhone, has.supportEmail,
        has.wifiSsid, has.wifiPassword, has.wifiSecurity, has.wifiFrequency, has.wifiInstructions,
      ],
    );
    const updated = (Array.isArray(upsertedRaw) && Array.isArray(upsertedRaw[0]) ? upsertedRaw[0] : Array.isArray(upsertedRaw) ? upsertedRaw : []) as Array<{ id: string; revision: number }>;
    if (!updated[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');

    if (has.timingLabel || has.supportPhone || has.supportEmail) {
      await manager.query(
        `UPDATE public.branches
            SET working_hours = CASE WHEN $3::boolean THEN $4 ELSE working_hours END,
                phone = CASE WHEN $5::boolean THEN $6 ELSE phone END,
                email = CASE WHEN $7::boolean THEN $8 ELSE email END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, targetBranchId, has.timingLabel, vals.timingLabel, has.supportPhone, vals.supportPhone, has.supportEmail, vals.supportEmail],
      );
    }

    const changedFields = (Object.keys(has) as Array<keyof typeof has>).filter((k) => has[k]);
    await writeBranchInfoAuditAndOutbox(manager, {
      libraryId, branchId: targetBranchId, rowId: updated[0].id,
      previousRevision: prev?.revision ?? 0, newRevision: updated[0].revision,
      previousTimingLabel: prev?.timing_label ?? null, previousWifiSecurity: prev?.wifi_security ?? null,
      changedFields, wifiPasswordChanged: has.wifiPassword, actor,
    });
    return this.getBranchInfo(manager, libraryId, targetBranchId);
  }
}
