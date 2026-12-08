// RESPONSIBILITY: Parameterized SQL repository for admin_assets CRUD, AMC updates, and KPI aggregation.
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';
import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterNotFoundException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { type AdminAssetSqlRow, mapAdminAssetRowToDomain } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';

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

@Injectable()
export class AdminAssetsRegisterRepository {
  async listAssets(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
    category?: string,
    status?: string,
    amcStatus?: string,
  ): Promise<AdminAssetDomain[]> {
    const params: unknown[] = [gymId];
    let sql = `
      SELECT a.*, b.name AS branch_name
        FROM public.admin_assets a
        LEFT JOIN public.branches b ON b.id = a.branch_id AND b.deleted_at IS NULL
       WHERE a.gym_id = $1::uuid AND a.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND a.branch_id = $${params.length}::uuid`;
    }
    if (category) {
      params.push(category);
      sql += ` AND a.category = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND a.status = $${params.length}`;
    }
    if (amcStatus) {
      params.push(amcStatus);
      sql += ` AND a.amc_status = $${params.length}`;
    }
    sql += ` ORDER BY a.created_at DESC`;

    const rows = (await manager.query(sql, params)) as AdminAssetSqlRow[];
    return rows.map(mapAdminAssetRowToDomain);
  }

  async getKpis(manager: EntityManager, gymId: string, branchId?: string): Promise<AdminAssetsRegisterKpisDomain> {
    const params: unknown[] = [gymId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS total_assets,
         COUNT(*) FILTER (WHERE status = 'OPERATIONAL')::int AS operational_count,
         COUNT(*) FILTER (WHERE status = 'MAINTENANCE_REQUIRED')::int AS maintenance_required_count,
         COUNT(*) FILTER (WHERE status = 'UNDER_REPAIR')::int AS under_repair_count,
         COUNT(*) FILTER (WHERE status = 'DISPOSED')::int AS disposed_count,
         COUNT(*) FILTER (WHERE amc_status = 'ACTIVE_AMC')::int AS active_amc_count,
         COUNT(*) FILTER (WHERE amc_status = 'EXPIRED_NO_AMC')::int AS expired_amc_count,
         COALESCE(SUM(purchase_cost_minor), 0)::text AS total_purchase_cost_minor,
         COALESCE(SUM(current_book_value_minor), 0)::text AS total_book_value_minor
       FROM public.admin_assets
      WHERE gym_id = $1::uuid AND deleted_at IS NULL${branchFilter}`,
      params,
    )) as KpisRow[];

    const row = rows[0] ?? {
      total_assets: 0,
      operational_count: 0,
      maintenance_required_count: 0,
      under_repair_count: 0,
      disposed_count: 0,
      active_amc_count: 0,
      expired_amc_count: 0,
      total_purchase_cost_minor: '0',
      total_book_value_minor: '0',
    };

    return {
      totalAssets: row.total_assets,
      operationalCount: row.operational_count,
      maintenanceRequiredCount: row.maintenance_required_count,
      underRepairCount: row.under_repair_count,
      disposedCount: row.disposed_count,
      activeAmcCount: row.active_amc_count,
      expiredAmcCount: row.expired_amc_count,
      totalPurchaseCostMinor: row.total_purchase_cost_minor,
      totalBookValueMinor: row.total_book_value_minor,
      currency: 'INR',
    };
  }

  async getById(manager: EntityManager, gymId: string, id: string): Promise<AdminAssetDomain> {
    const rows = (await manager.query(
      `SELECT a.*, b.name AS branch_name
         FROM public.admin_assets a
         LEFT JOIN public.branches b ON b.id = a.branch_id AND b.deleted_at IS NULL
        WHERE a.gym_id = $1::uuid AND a.id = $2::uuid AND a.deleted_at IS NULL`,
      [gymId, id],
    )) as AdminAssetSqlRow[];
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return mapAdminAssetRowToDomain(rows[0]!);
  }

  async createAsset(
    manager: EntityManager,
    input: {
      gymId: string;
      branchId: string;
      assetCode: string;
      name: string;
      category: AdminAssetCategory;
      locationWithinBranch: string | null;
      purchaseDate: string | null;
      purchaseCostMinor: string;
      currentBookValueMinor: string;
      currency: string;
      vendorName: string | null;
      vendorContact: string | null;
      warrantyExpiryDate: string | null;
      amcStatus: AdminAssetAmcStatus;
      amcVendorName: string | null;
      amcVendorContact: string | null;
      amcExpiryDate: string | null;
      lastServiceDate: string | null;
      nextScheduledServiceDate: string | null;
      status: AdminAssetStatus;
      serialNumber: string | null;
      notes: string | null;
    },
  ): Promise<AdminAssetDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND gym_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.gymId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminAssetsRegisterValidationException('Referenced branchId does not exist for this gym');
    }

    const dupCheck = (await manager.query(
      `SELECT id FROM public.admin_assets WHERE gym_id = $1::uuid AND LOWER(asset_code) = LOWER($2) AND deleted_at IS NULL`,
      [input.gymId, input.assetCode],
    )) as Array<{ id: string }>;
    if (dupCheck.length > 0) {
      throw new AdminAssetsRegisterConflictException('Asset code already exists for this gym');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_assets (
        gym_id, branch_id, asset_code, name, category, location_within_branch,
        purchase_date, purchase_cost_minor, current_book_value_minor, currency,
        vendor_name, vendor_contact, warranty_expiry_date, amc_status,
        amc_vendor_name, amc_vendor_contact, amc_expiry_date,
        last_service_date, next_scheduled_service_date, status, serial_number, notes
      ) VALUES (
        $1::uuid, $2::uuid, $3, $4, $5, $6,
        $7::date, $8::bigint, $9::bigint, $10,
        $11, $12, $13::date, $14,
        $15, $16, $17::date,
        $18::date, $19::date, $20, $21, $22
      ) RETURNING *`,
      [
        input.gymId,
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
        input.amcStatus,
        input.amcVendorName,
        input.amcVendorContact,
        input.amcExpiryDate,
        input.lastServiceDate,
        input.nextScheduledServiceDate,
        input.status,
        input.serialNumber,
        input.notes,
      ],
    )) as AdminAssetSqlRow[];
    return mapAdminAssetRowToDomain(rows[0]!);
  }

  async updateAsset(
    manager: EntityManager,
    gymId: string,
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
  ): Promise<AdminAssetDomain> {
    const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [gymId, id];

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

    const rows = (await manager.query(
      `UPDATE public.admin_assets SET ${sets.join(', ')} WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING *`,
      params,
    )) as AdminAssetSqlRow[];
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return mapAdminAssetRowToDomain(rows[0]!);
  }

  async updateAmc(
    manager: EntityManager,
    gymId: string,
    id: string,
    input: {
      amcStatus: AdminAssetAmcStatus;
      amcVendorName?: string | null;
      amcVendorContact?: string | null;
      amcExpiryDate?: string | null;
      lastServiceDate?: string | null;
      nextScheduledServiceDate?: string | null;
    },
  ): Promise<AdminAssetDomain> {
    const sets: string[] = ['amc_status = $3', 'updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [gymId, id, input.amcStatus];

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

    const rows = (await manager.query(
      `UPDATE public.admin_assets SET ${sets.join(', ')} WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING *`,
      params,
    )) as AdminAssetSqlRow[];
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return mapAdminAssetRowToDomain(rows[0]!);
  }

  async softDeleteAsset(manager: EntityManager, gymId: string, id: string): Promise<{ id: string }> {
    const rows = (await manager.query(
      `UPDATE public.admin_assets SET deleted_at = NOW(), updated_at = NOW() WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING id`,
      [gymId, id],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return { id: rows[0]!.id };
  }
}
