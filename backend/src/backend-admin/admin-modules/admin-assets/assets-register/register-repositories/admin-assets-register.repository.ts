// RESPONSIBILITY: Parameterized SQL repository for admin_assets CRUD, AMC updates, and KPI aggregation.
// FLOW: AdminAssetsRegisterService -> AdminAssetsRegisterRepository -> PostgreSQL (admin_assets)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterNotFoundException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { type AdminAssetSqlRow, mapAdminAssetRowToDomain } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';
import { AdminAssetsRegisterRepositoryBase } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

interface KpisRow {
  total_assets: number;
  operational_count: number;
  maintenance_required_count: number;
  under_repair_count: number;
  disposed_count: number;
  active_amc_count: number;
  expired_amc_count: number;
  total_purchase_cost_minor: string;
  total_book_value_minor: string;
}

/**
 * [Scope: TENANT_DB] admin-assets-register.repository implementation.
 */
@Injectable()
export class AdminAssetsRegisterRepository extends AdminAssetsRegisterRepositoryBase {

  async updateAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    patch: {
      name?: string;
      category?: AdminAssetCategory;
      locationWithinBranch?: string | null;
      currentBookValueMinor?: string;
      status?: AdminAssetStatus;
      lastServiceDate?: string | null;
      nextScheduledServiceDate?: string | null;
      serialNumber?: string | null;
      notes?: string | null;
    },
    branchId?: string,
  ): Promise<AdminAssetDomain> {
    const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [libraryId, id];

    if (patch.name !== undefined) {
      params.push(patch.name);
      sets.push(`name = $${params.length}`);
    }
    if (patch.category !== undefined) {
      params.push(patch.category);
      sets.push(`category = $${params.length}`);
    }
    if (patch.locationWithinBranch !== undefined) {
      params.push(patch.locationWithinBranch);
      sets.push(`location_within_branch = $${params.length}`);
    }
    if (patch.currentBookValueMinor !== undefined) {
      params.push(patch.currentBookValueMinor);
      sets.push(`current_book_value_minor = $${params.length}::bigint`);
    }
    if (patch.status !== undefined) {
      params.push(patch.status);
      sets.push(`status = $${params.length}`);
    }
    if (patch.lastServiceDate !== undefined) {
      params.push(patch.lastServiceDate);
      sets.push(`last_service_date = $${params.length}::date`);
    }
    if (patch.nextScheduledServiceDate !== undefined) {
      params.push(patch.nextScheduledServiceDate);
      sets.push(`next_scheduled_service_date = $${params.length}::date`);
    }
    if (patch.serialNumber !== undefined) {
      params.push(patch.serialNumber);
      sets.push(`serial_number = $${params.length}`);
    }
    if (patch.notes !== undefined) {
      params.push(patch.notes);
      sets.push(`notes = $${params.length}`);
    }

    let branchPredicate = '';
    if (branchId) {
      params.push(branchId);
      branchPredicate = ` AND branch_id = $${params.length}::uuid`;
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_assets SET ${sets.join(', ')} WHERE library_id = $1::uuid AND id = $2::uuid${branchPredicate} AND deleted_at IS NULL RETURNING *, COALESCE((SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.library_id = library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`,
      params,
    )) as AdminAssetSqlRow[];
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return mapAdminAssetRowToDomain(rows[0]!);
  }


  async updateAmc(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: {
      amcStatus: AdminAssetAmcStatus;
      amcVendorName?: string | null;
      amcVendorContact?: string | null;
      amcExpiryDate?: string | null;
      lastServiceDate?: string | null;
      nextScheduledServiceDate?: string | null;
      notes?: string | null;
    },
    branchId?: string,
  ): Promise<AdminAssetDomain> {
    const sets: string[] = ['amc_status = $3', 'updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [libraryId, id, input.amcStatus];

    if (input.amcVendorName !== undefined) {
      params.push(input.amcVendorName);
      sets.push(`amc_vendor_name = $${params.length}`);
    }
    if (input.amcVendorContact !== undefined) {
      params.push(input.amcVendorContact);
      sets.push(`amc_vendor_contact = $${params.length}`);
    }
    if (input.amcExpiryDate !== undefined) {
      params.push(input.amcExpiryDate);
      sets.push(`amc_expiry_date = $${params.length}::date`);
    }
    if (input.lastServiceDate !== undefined) {
      params.push(input.lastServiceDate);
      sets.push(`last_service_date = $${params.length}::date`);
    }
    if (input.nextScheduledServiceDate !== undefined) {
      params.push(input.nextScheduledServiceDate);
      sets.push(`next_scheduled_service_date = $${params.length}::date`);
    }
    if (input.notes !== undefined) {
      params.push(input.notes);
      sets.push(`notes = $${params.length}`);
    }

    let amcBranchPredicate = '';
    if (branchId) {
      params.push(branchId);
      amcBranchPredicate = ` AND branch_id = $${params.length}::uuid`;
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_assets SET ${sets.join(', ')} WHERE library_id = $1::uuid AND id = $2::uuid${amcBranchPredicate} AND deleted_at IS NULL RETURNING *, COALESCE((SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.library_id = library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`,
      params,
    )) as AdminAssetSqlRow[];
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return mapAdminAssetRowToDomain(rows[0]!);
  }


  async softDeleteAsset(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ id: string }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_assets SET deleted_at = NOW(), updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL RETURNING id`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return { id: rows[0]!.id };
  }
}
