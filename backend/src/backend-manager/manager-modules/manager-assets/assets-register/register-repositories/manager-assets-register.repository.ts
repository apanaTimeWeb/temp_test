// RESPONSIBILITY: Parameterized SQL repository for manager branch asset register (admin_assets).
// FLOW: ManagerAssetsRegisterService -> ManagerAssetsRegisterRepository -> PostgreSQL (admin_assets)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAssetsRegisterNotFoundException } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  CreateManagerAssetDto,
  ManagerAssetsRegisterQueryDto,
  UpdateManagerAssetDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';

/**
 * [Scope: TENANT_DB] manager-assets-register.repository implementation.
 */
@Injectable()
export class ManagerAssetsRegisterRepository {
  async listAssets(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAssetsRegisterQueryDto,
  ): Promise<ManagerAssetRegisterDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND status = $${params.length}`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", asset_code AS "assetCode", name, category,
        location_within_branch AS "locationWithinBranch",
        purchase_date::text AS "purchaseDate",
        purchase_cost_minor::double precision AS "purchaseCostMinor",
        current_book_value_minor::double precision AS "currentBookValueMinor",
        currency, vendor_name AS "vendorName",
        warranty_expiry_date::text AS "warrantyExpiryDate",
        amc_status AS "amcStatus", status, serial_number AS "serialNumber", notes
       FROM public.admin_assets
      WHERE ${where}
      ORDER BY created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerAssetRegisterDomain[];

    return rows;
  }

  private async findAssetById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerAssetRegisterDomain> {
    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", asset_code AS "assetCode", name, category,
        location_within_branch AS "locationWithinBranch",
        purchase_date::text AS "purchaseDate",
        purchase_cost_minor::double precision AS "purchaseCostMinor",
        current_book_value_minor::double precision AS "currentBookValueMinor",
        currency, vendor_name AS "vendorName",
        warranty_expiry_date::text AS "warrantyExpiryDate",
        amc_status AS "amcStatus", status, serial_number AS "serialNumber", notes
       FROM public.admin_assets
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerAssetRegisterDomain[];
    const row = rows[0];
    if (!row) throw new ManagerAssetsRegisterNotFoundException('Asset not found');
    return row;
  }

  async createAsset(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerAssetDto,
  ): Promise<ManagerAssetRegisterDomain> {
    const id = randomUUID();
    const assetCode = `AST-${randomUUID().slice(0, 6).toUpperCase()}`;
    const purchaseDate = dto.purchaseDate ? dto.purchaseDate.slice(0, 10) : new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.admin_assets (
        id, library_id, branch_id, asset_code, name, category, location_within_branch,
        purchase_date, purchase_cost_minor, current_book_value_minor, currency,
        vendor_name, amc_status, status, serial_number, notes
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
        $8::date, $9::bigint, $9::bigint, 'INR',
        $10, 'NONE', 'WORKING', $11, $12
      )`,
      [
        id,
        libraryId,
        dto.branchId,
        assetCode,
        dto.name.trim(),
        dto.category.trim(),
        dto.locationWithinBranch?.trim() || 'Main Reading Hall',
        purchaseDate,
        dto.purchaseCostMinor,
        dto.vendorName?.trim() || 'Direct Purchase',
        dto.serialNumber?.trim() ?? null,
        dto.notes?.trim() ?? null,
      ],
    );

    return this.findAssetById(manager, libraryId, id);
  }

  async resolveDefaultBranchId(
    manager: EntityManager,
    libraryId: string,
  ): Promise<string | null> {
    const settingsRows = (await manager.query(
      `SELECT branch_id AS "branchId"
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) {
      return settingsRows[0].branchId;
    }
    const branchRows = (await manager.query(
      `SELECT id AS "branchId"
         FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return branchRows[0]?.branchId ?? null;
  }

  async updateAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpdateManagerAssetDto,
  ): Promise<ManagerAssetRegisterDomain> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_assets
          SET name = COALESCE($3, name),
              location_within_branch = COALESCE($4, location_within_branch),
              status = COALESCE($5, status),
              notes = COALESCE($6, notes),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING branch_id`,
      [
        libraryId,
        id,
        dto.name?.trim() ?? null,
        dto.locationWithinBranch?.trim() ?? null,
        dto.status?.trim().toUpperCase() ?? null,
        dto.notes?.trim() ?? null,
      ],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ branch_id: string }>;

    if (!updated[0]) throw new ManagerAssetsRegisterNotFoundException('Asset not found');
    return this.findAssetById(manager, libraryId, id);
  }

  async softDeleteAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<{ id: string; deleted: boolean }> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_assets SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ id: string }>;

    if (!updated[0]) throw new ManagerAssetsRegisterNotFoundException('Asset not found');
    return { id, deleted: true };
  }
}
