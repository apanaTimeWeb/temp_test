// RESPONSIBILITY: Parameterized SQL repository for manager branch info with revision bump, audit, and outbox.
// FLOW: ManagerSettingsBranchInfoService -> ManagerSettingsBranchInfoRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_BRANCH_INFO_DEFAULT_TIMEZONE,
  MANAGER_BRANCH_INFO_EVENTS,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import {
  ManagerSettingsBranchInfoForbiddenException,
  ManagerSettingsBranchInfoNotFoundException,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';
import { ManagerSettingsBranchInfoMapper } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info.mapper.js';
import {
  assertBranchInfoBelongsToLibrary,
  sanitizeBranchText,
  sanitizeWifiSecret,
  toBranchUuidOrNull,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerBranchInfoDomain,
  ManagerBranchInfoWifiCredentialsDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import type {
  ManagerBranchInfoActorContext,
  ManagerBranchInfoRow,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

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
        bs.manager_name AS "managerName", COALESCE(NULLIF(bs.timing_label, ''), b.working_hours) AS "timingLabel",
        COALESCE(NULLIF(bs.timing_label, ''), b.working_hours) AS "workingHours",
        COALESCE(NULLIF(bs.total_capacity, 0), b.capacity, 0) AS "totalCapacity",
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
      ORDER BY b.created_at ASC, b.id ASC
      LIMIT 1`,
      params,
    )) as ManagerBranchInfoRow[];

    if (!rows[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');
    return ManagerSettingsBranchInfoMapper.toDomain(rows[0]);
  }

  async getWifiCredentials(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerBranchInfoWifiCredentialsDomain> {
    if (branchId) await assertBranchInfoBelongsToLibrary(manager, libraryId, branchId);
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND bs.branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const rows = (await manager.query(
      `SELECT bs.branch_id AS "branchId", bs.wifi_ssid AS "wifiSsid",
              bs.wifi_password AS "wifiPassword", bs.wifi_security AS "wifiSecurity",
              bs.wifi_frequency AS "wifiFrequency", bs.wifi_instructions AS "wifiInstructions"
         FROM public.admin_branch_settings bs
        WHERE bs.library_id = $1::uuid AND bs.deleted_at IS NULL${branchFilter}
        ORDER BY bs.created_at ASC, bs.id ASC
        LIMIT 1`,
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
    const lookupParams: unknown[] = scopedBranchId ? [libraryId, scopedBranchId] : [libraryId];
    const branchClause = scopedBranchId ? ' AND branch_id = $2::uuid' : '';
    const existing = (await manager.query(
      `SELECT id, branch_id, timing_label, wifi_security, wifi_frequency, revision
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid${branchClause} AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC
        LIMIT 1
        FOR UPDATE`,
      lookupParams,
    )) as Array<{ id: string; branch_id: string; timing_label: string | null; wifi_security: string; wifi_frequency: string | null; revision: number }>;
    const row = existing[0];
    if (!row) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');
    if (scopedBranchId && row.branch_id !== scopedBranchId) {
      throw new ManagerSettingsBranchInfoForbiddenException('Cross-branch update denied');
    }

    const timingLabel = sanitizeBranchText(dto.timingLabel, 120);
    const supportPhone = sanitizeBranchText(dto.supportPhone, 32);
    const supportEmail = sanitizeBranchText(dto.supportEmail, 254);
    const wifiSsid = sanitizeBranchText(dto.wifiSsid, 120);
    const wifiPassword = sanitizeWifiSecret(dto.wifiPassword, 120);
    const wifiSecurity = sanitizeBranchText(dto.wifiSecurity, 32);
    const wifiFrequency = sanitizeBranchText(dto.wifiFrequency, 80);
    const wifiInstructions = sanitizeBranchText(dto.wifiInstructions, 500);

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
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        RETURNING id, revision`,
      [
        libraryId, row.branch_id, timingLabel, supportPhone, supportEmail,
        wifiSsid, wifiPassword, wifiSecurity, wifiFrequency, wifiInstructions,
      ],
    );
    const updated = (Array.isArray(updatedRaw) && Array.isArray(updatedRaw[0]) ? updatedRaw[0] : Array.isArray(updatedRaw) ? updatedRaw : []) as Array<{ id: string; revision: number }>;
    if (!updated[0]) throw new ManagerSettingsBranchInfoNotFoundException('Branch settings not found');

    const actorId = toBranchUuidOrNull(actor.actorId);
    const requestId = toBranchUuidOrNull(actor.requestId);
    const changedFields = [
      timingLabel !== null ? 'timingLabel' : null, supportPhone !== null ? 'supportPhone' : null,
      supportEmail !== null ? 'supportEmail' : null, wifiSsid !== null ? 'wifiSsid' : null,
      wifiPassword !== null ? 'wifiPassword' : null, wifiSecurity !== null ? 'wifiSecurity' : null,
      wifiFrequency !== null ? 'wifiFrequency' : null, wifiInstructions !== null ? 'wifiInstructions' : null,
    ].filter((f): f is string => f !== null);

    await manager.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, library_id, old_value, new_value, detail
       ) VALUES (
         $1::uuid, $2::uuid, $3, 'BRANCH_INFO_UPDATED', NOW(), 'SUCCESS',
         'admin_branch_settings', $4::text, $5::uuid, $6::uuid, $7::jsonb, $8::jsonb, $9
       )`,
      [
        randomUUID(), actorId, actor.actorRole ?? null, updated[0].id, requestId, libraryId,
        JSON.stringify({ revision: row.revision, timingLabel: row.timing_label, wifiSecurity: row.wifi_security }),
        JSON.stringify({ revision: updated[0].revision, changedFields, wifiPasswordChanged: wifiPassword !== null }),
        `Updated branch settings (${changedFields.join(', ') || 'no-op'})`.slice(0, 255),
      ],
    );
    const outboxEventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(), outboxEventId, MANAGER_BRANCH_INFO_EVENTS.UPDATED, updated[0].id,
        JSON.stringify({ eventId: outboxEventId, libraryId, branchId: row.branch_id, actorId, requestId, changedFields, wifiPasswordChanged: wifiPassword !== null }),
      ],
    );

    return this.getBranchInfo(manager, libraryId, row.branch_id);
  }
}
