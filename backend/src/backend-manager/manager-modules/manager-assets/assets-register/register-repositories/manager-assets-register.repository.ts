// RESPONSIBILITY: Concern-split transactional write repository for manager assets register (Rules 7, 0G, 41, 95).
// FLOW: ManagerAssetsRegisterService -> ManagerAssetsRegisterRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY,
  MANAGER_ASSETS_REGISTER_DEFAULT_LOCATION,
  MANAGER_ASSETS_REGISTER_DEFAULT_VENDOR,
  ManagerAssetRegisterStatus,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import { ManagerAssetsRegisterNotFoundException } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';
import { ManagerAssetsRegisterReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  CreateManagerAssetDto,
  UpdateManagerAssetDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';
import type {
  ManagerAssetRegisterDeleteOutcome,
  ManagerAssetRegisterUpdateOutcome,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-types/manager-assets-register.types.js';

function extractReturning<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

/**
 * [Scope: TENANT_DB] Transactional writes on public.admin_assets (owner: backend-admin/admin-assets).
 */
@Injectable()
export class ManagerAssetsRegisterRepository {
  constructor(private readonly readRepository: ManagerAssetsRegisterReadRepository) {}

  /**
   * Registers a new branch asset with canonical OPERATIONAL status enum and collision-resistant asset_code.
   */
  async createAsset(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    purchaseDate: string,
    dto: CreateManagerAssetDto,
  ): Promise<ManagerAssetRegisterDomain> {
    const id = randomUUID();
    const assetCode = `AST-${randomBytes(4).toString('hex').toUpperCase()}`;
    const costStr = String(dto.purchaseCostMinor);

    await manager.query(
      `INSERT INTO public.admin_assets (
        id, library_id, branch_id, asset_code, name, category, location_within_branch,
        purchase_date, purchase_cost_minor, current_book_value_minor, currency,
        vendor_name, amc_status, status, serial_number, notes, revision
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
        $8::date, $9::bigint, $9::bigint, $10,
        $11, 'NONE'::public.admin_assets_amc_status_enum, $12::public.admin_assets_status_enum, $13, $14, 0
      )`,
      [
        id,
        libraryId,
        branchId,
        assetCode,
        dto.name.trim(),
        dto.category.trim(),
        dto.locationWithinBranch?.trim() || MANAGER_ASSETS_REGISTER_DEFAULT_LOCATION,
        purchaseDate,
        costStr,
        MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY,
        dto.vendorName?.trim() || MANAGER_ASSETS_REGISTER_DEFAULT_VENDOR,
        ManagerAssetRegisterStatus.OPERATIONAL,
        dto.serialNumber?.trim() || null,
        dto.notes?.trim() || null,
      ],
    );

    const saved = await this.readRepository.findById(manager, libraryId, id, branchId);
    if (!saved) throw new ManagerAssetsRegisterNotFoundException('Created asset could not be reloaded.');
    return saved;
  }

  /**
   * Updates an asset inside tenant/branch scope using FOR UPDATE, explicit PG enum cast, and revision increment.
   */
  async updateAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpdateManagerAssetDto,
    nextStatus: ManagerAssetRegisterStatus | null,
    branchId?: string,
  ): Promise<ManagerAssetRegisterUpdateOutcome> {
    const existingRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, name, status::text AS status
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; name: string; status: string }>;

    const existing = existingRows[0];
    if (!existing) throw new ManagerAssetsRegisterNotFoundException('Asset not found in tenant/branch scope.');

    const setClauses = [
      `name = COALESCE($3, name)`,
      `location_within_branch = COALESCE($4, location_within_branch)`,
      ...(nextStatus !== null ? [`status = $5::public.admin_assets_status_enum`] : []),
      `notes = COALESCE($${nextStatus !== null ? 6 : 5}, notes)`,
      `revision = revision + 1`,
      `updated_at = NOW()`,
    ];
    const params: unknown[] = [
      libraryId,
      id,
      dto.name?.trim() ?? null,
      dto.locationWithinBranch?.trim() ?? null,
      ...(nextStatus !== null ? [nextStatus] : []),
      dto.notes?.trim() ?? null,
      existing.branch_id,
    ];
    const branchParamIdx = params.length;

    await manager.query(
      `UPDATE public.admin_assets
          SET ${setClauses.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $${branchParamIdx}::uuid AND deleted_at IS NULL`,
      params,
    );

    const updated = await this.readRepository.findById(manager, libraryId, id, existing.branch_id);
    if (!updated) throw new ManagerAssetsRegisterNotFoundException('Updated asset could not be reloaded.');
    return { asset: updated, previousStatus: existing.status, previousName: existing.name };
  }

  /**
   * Soft-deletes an asset strictly scoped by libraryId and optional/forced branchId, bumping revision.
   */
  async softDeleteAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<ManagerAssetRegisterDeleteOutcome> {
    const rows = extractReturning<{ id: string; branchId: string; assetCode: string; status: string }>(
      await manager.query(
        `UPDATE public.admin_assets
            SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND ($3::uuid IS NULL OR branch_id = $3::uuid)
            AND deleted_at IS NULL
          RETURNING id::text AS id, branch_id::text AS "branchId", asset_code AS "assetCode", status::text AS status`,
        [libraryId, id, branchId ?? null],
      ),
    );
    if (!rows[0]) throw new ManagerAssetsRegisterNotFoundException('Asset not found in tenant/branch scope.');
    return {
      id: rows[0].id,
      branchId: rows[0].branchId,
      assetCode: rows[0].assetCode,
      previousStatus: rows[0].status,
    };
  }
}
