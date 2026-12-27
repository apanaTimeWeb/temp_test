// RESPONSIBILITY: Parameterized upsert, public.branches sync, and DTO sanitization helpers for manager branch settings writes (Rule 75).
// FLOW: ManagerSettingsBranchInfoRepository.updateBranchInfo -> manager-settings-branch-info-write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  sanitizeBranchText,
  sanitizeWifiSecret,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';

export interface BranchInfoPatchFlags {
  readonly has: {
    readonly timingLabel: boolean;
    readonly supportPhone: boolean;
    readonly supportEmail: boolean;
    readonly wifiSsid: boolean;
    readonly wifiPassword: boolean;
    readonly wifiSecurity: boolean;
    readonly wifiFrequency: boolean;
    readonly wifiInstructions: boolean;
  };
  readonly vals: {
    readonly timingLabel: string | null;
    readonly supportPhone: string | null;
    readonly supportEmail: string | null;
    readonly wifiSsid: string | null;
    readonly wifiPassword: string | null;
    readonly wifiSecurity: string | null;
    readonly wifiFrequency: string | null;
    readonly wifiInstructions: string | null;
  };
}

export function extractBranchInfoPatch(dto: UpdateManagerBranchInfoDto): BranchInfoPatchFlags {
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
  return {
    has,
    vals: {
      timingLabel: has.timingLabel ? sanitizeBranchText(dto.timingLabel, 120) : null,
      supportPhone: has.supportPhone ? sanitizeBranchText(dto.supportPhone, 32) : null,
      supportEmail: has.supportEmail ? sanitizeBranchText(dto.supportEmail, 254) : null,
      wifiSsid: has.wifiSsid ? sanitizeBranchText(dto.wifiSsid, 120) : null,
      wifiPassword: has.wifiPassword ? sanitizeWifiSecret(dto.wifiPassword, 120) : null,
      wifiSecurity: has.wifiSecurity ? sanitizeBranchText(dto.wifiSecurity, 32) : null,
      wifiFrequency: has.wifiFrequency ? sanitizeBranchText(dto.wifiFrequency, 80) : null,
      wifiInstructions: has.wifiInstructions ? sanitizeBranchText(dto.wifiInstructions, 500) : null,
    },
  };
}

export async function upsertBranchInfoSettings(
  manager: EntityManager,
  libraryId: string,
  targetBranchId: string,
  patch: BranchInfoPatchFlags,
): Promise<{ id: string; revision: number } | undefined> {
  const { has, vals } = patch;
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
  return updated[0];
}
