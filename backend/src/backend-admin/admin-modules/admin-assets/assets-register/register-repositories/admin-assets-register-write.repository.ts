// RESPONSIBILITY: Parameterized write SQL queries with qualified RETURNING subqueries, audit_logs, and outbox_events.
// FLOW: AdminAssetsRegisterRepository -> admin-assets-register-write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import { AdminAssetsRegisterConflictException } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';

import {
  mapAdminAssetRowToDomain,
  toDbAmcStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminAssetDomain } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';
import type {
  AdminAssetAuditLogInput,
  AdminAssetCreateInput,
  AdminAssetOutboxEventInput,
  AdminAssetSqlRow,
  AdminAssetUpdateAmcPatch,
  AdminAssetUpdatePatch,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-types/admin-assets-register.types.js';

const BRANCH_NAME_RETURNING = `COALESCE((SELECT b.name FROM public.branches b WHERE b.id = public.admin_assets.branch_id AND b.library_id = public.admin_assets.library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`;

const INSERT_ASSET_SQL = `INSERT INTO public.admin_assets (
  library_id, branch_id, asset_code, name, category, location_within_branch,
  purchase_date, purchase_cost_minor, current_book_value_minor, currency,
  vendor_name, vendor_contact, warranty_expiry_date, amc_status,
  amc_vendor_name, amc_vendor_contact, amc_expiry_date,
  last_service_date, next_scheduled_service_date, status, serial_number, notes
) VALUES (
  $1::uuid, $2::uuid, $3, $4, $5, $6,
  $7::date, $8::bigint, $9::bigint, $10,
  $11, $12, $13::date, $14::public.admin_assets_amc_status_enum,
  $15, $16, $17::date,
  $18::date, $19::date, $20::public.admin_assets_status_enum, $21, $22
) RETURNING *, ${BRANCH_NAME_RETURNING}`;

export async function insertAdminAsset(
  manager: EntityManager,
  input: AdminAssetCreateInput,
): Promise<AdminAssetDomain> {
  const rows = extractReturningRows(
    await manager.query(INSERT_ASSET_SQL, [
      input.libraryId,
      input.branchId,
      input.assetCode,
      input.name,
      input.category,
      input.locationWithinBranch,
      input.purchaseDate,
      input.purchaseCostMinor,
      input.currentBookValueMinor,
      input.currency,
      input.vendorName,
      input.vendorContact,
      input.warrantyExpiryDate,
      toDbAmcStatus(input.amcStatus),
      input.amcVendorName,
      input.amcVendorContact,
      input.amcExpiryDate,
      input.lastServiceDate,
      input.nextScheduledServiceDate,
      input.status,
      input.serialNumber,
      input.notes,
    ]),
  ) as AdminAssetSqlRow[];
  return mapAdminAssetRowToDomain(rows[0]!);
}

export async function updateAdminAssetRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  patch: AdminAssetUpdatePatch,
  branchId?: string,
): Promise<AdminAssetDomain | null> {
  // FIN-09: Block retiring or disposing an asset while open maintenance logs exist.
  const nextStatusUpper = String(patch.status ?? '').toUpperCase();
  if (nextStatusUpper === 'DISPOSED' || nextStatusUpper === 'RETIRED') {
    const activeMaintenance = (await manager.query(
      `SELECT 1 FROM public.manager_asset_maintenance_logs
        WHERE library_id = $1::uuid AND asset_id = $2::uuid
          AND status::text IN ('OPEN', 'PENDING', 'IN_PROGRESS') AND deleted_at IS NULL LIMIT 1`,
      [libraryId, id],
    )) as Array<Record<string, unknown>>;
    if (activeMaintenance.length > 0) {
      throw new AdminAssetsRegisterConflictException('Cannot dispose or retire asset while open maintenance logs exist');
    }
  }
  const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
  const params: unknown[] = [libraryId, id];
  const push = (col: string, val: unknown, cast = ''): void => {
    params.push(val);
    sets.push(`${col} = $${params.length}${cast}`);
  };
  if (patch.name !== undefined) push('name', patch.name);
  if (patch.category !== undefined) push('category', patch.category);
  if (patch.locationWithinBranch !== undefined) push('location_within_branch', patch.locationWithinBranch);
  if (patch.purchaseCostMinor !== undefined) push('purchase_cost_minor', patch.purchaseCostMinor, '::bigint');
  if (patch.currentBookValueMinor !== undefined) push('current_book_value_minor', patch.currentBookValueMinor, '::bigint');
  if (patch.vendorName !== undefined) push('vendor_name', patch.vendorName);
  if (patch.vendorContact !== undefined) push('vendor_contact', patch.vendorContact);
  if (patch.warrantyExpiryDate !== undefined) push('warranty_expiry_date', patch.warrantyExpiryDate, '::date');
  if (patch.status !== undefined) push('status', patch.status, '::public.admin_assets_status_enum');
  if (patch.lastServiceDate !== undefined) push('last_service_date', patch.lastServiceDate, '::date');
  if (patch.nextScheduledServiceDate !== undefined) push('next_scheduled_service_date', patch.nextScheduledServiceDate, '::date');
  if (patch.serialNumber !== undefined) push('serial_number', patch.serialNumber);
  if (patch.notes !== undefined) push('notes', patch.notes);

  let branchPredicate = '';
  if (branchId) {
    params.push(branchId);
    branchPredicate = ` AND branch_id = $${params.length}::uuid`;
  }
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_assets SET ${sets.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid${branchPredicate} AND deleted_at IS NULL
        RETURNING *, ${BRANCH_NAME_RETURNING}`,
      params,
    ),
  ) as AdminAssetSqlRow[];
  return rows[0] ? mapAdminAssetRowToDomain(rows[0]) : null;
}

export async function updateAdminAssetAmcRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  patch: AdminAssetUpdateAmcPatch,
  branchId?: string,
): Promise<AdminAssetDomain | null> {
  const sets: string[] = ['amc_status = $3::public.admin_assets_amc_status_enum', 'updated_at = NOW()', 'revision = revision + 1'];
  const params: unknown[] = [libraryId, id, toDbAmcStatus(patch.amcStatus)];
  const push = (col: string, val: unknown, cast = ''): void => {
    params.push(val);
    sets.push(`${col} = $${params.length}${cast}`);
  };
  if (patch.amcVendorName !== undefined) push('amc_vendor_name', patch.amcVendorName);
  if (patch.amcVendorContact !== undefined) push('amc_vendor_contact', patch.amcVendorContact);
  if (patch.amcExpiryDate !== undefined) push('amc_expiry_date', patch.amcExpiryDate, '::date');
  if (patch.lastServiceDate !== undefined) push('last_service_date', patch.lastServiceDate, '::date');
  if (patch.nextScheduledServiceDate !== undefined) push('next_scheduled_service_date', patch.nextScheduledServiceDate, '::date');
  if (patch.notes !== undefined) push('notes', patch.notes);

  let branchPredicate = '';
  if (branchId) {
    params.push(branchId);
    branchPredicate = ` AND branch_id = $${params.length}::uuid`;
  }
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_assets SET ${sets.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid${branchPredicate} AND deleted_at IS NULL
        RETURNING *, ${BRANCH_NAME_RETURNING}`,
      params,
    ),
  ) as AdminAssetSqlRow[];
  return rows[0] ? mapAdminAssetRowToDomain(rows[0]) : null;
}

export async function softDeleteAdminAssetRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<{ id: string } | null> {
  const activeMaintenance = (await manager.query(
    `SELECT 1 FROM public.manager_asset_maintenance_logs
      WHERE library_id = $1::uuid AND asset_id = $2::uuid
        AND status::text IN ('OPEN', 'PENDING', 'IN_PROGRESS') AND deleted_at IS NULL LIMIT 1`,
    [libraryId, id],
  )) as Array<Record<string, unknown>>;
  if (activeMaintenance.length > 0) {
    throw new AdminAssetsRegisterConflictException('Cannot delete asset while active maintenance logs exist');
  }
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_assets
          SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  if (!rows[0]) return null;
  return { id: rows[0].id };
}

export async function insertAssetAuditLog(manager: EntityManager, input: AdminAssetAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_asset', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertAssetOutboxEvent(manager: EntityManager, input: AdminAssetOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION],
  );
}
