// RESPONSIBILITY: Concern-split transactional write repository for manager assets register (Rules 7, 0G, 41, 95).
// FLOW: ManagerAssetsRegisterService -> ManagerAssetsRegisterRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAssetRegisterStatus } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import {
  ManagerAssetsRegisterConflictException,
  ManagerAssetsRegisterNotFoundException,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';
import { ManagerAssetsRegisterReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-read.repository.js';
import {
  assertAssetAccountingInvariants,
  assertNoOpenMaintenanceLogs,
  buildAssetUpdateSql,
  ensureInitialMaintenanceTicketOnRepair,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-write.helper.js';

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
   * Registers a new branch asset honoring explicit status, warranty, and currency (zero fake location/vendor defaults).
   */
  async createAsset(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    purchaseDate: string,
    dto: CreateManagerAssetDto,
    resolvedStatus: ManagerAssetRegisterStatus,
    resolvedCurrency: string,
    warrantyExpiryDate: string | null,
  ): Promise<ManagerAssetRegisterDomain> {
    const id = randomUUID();
    const assetCode = `AST-${randomBytes(4).toString('hex').toUpperCase()}`;
    const costStr = String(dto.purchaseCostMinor);
    assertAssetAccountingInvariants({ purchaseDate, warrantyExpiryDate, purchaseCostMinor: costStr, currentBookValueMinor: costStr });

    await manager.query(
      `INSERT INTO public.admin_assets (
        id, library_id, branch_id, asset_code, name, category, location_within_branch,
        purchase_date, purchase_cost_minor, current_book_value_minor, currency,
        vendor_name, warranty_expiry_date, amc_status, status, serial_number, notes, revision
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
        $8::date, $9::bigint, $9::bigint, $10,
        $11, $12::date, 'NOT_APPLICABLE'::public.admin_assets_amc_status_enum, $13::public.admin_assets_status_enum, $14, $15, 0
      )`,
      [
        id,
        libraryId,
        branchId,
        assetCode,
        dto.name.trim(),
        dto.category.trim(),
        dto.locationWithinBranch?.trim() ?? '',
        purchaseDate,
        costStr,
        resolvedCurrency,
        dto.vendorName?.trim() ?? '',
        warrantyExpiryDate,
        resolvedStatus,
        dto.serialNumber?.trim() || null,
        dto.notes?.trim() || null,
      ],
    );

    if (resolvedStatus === ManagerAssetRegisterStatus.UNDER_REPAIR) {
      const today = await this.readRepository.resolveTenantBusinessDate(manager, libraryId);
      await ensureInitialMaintenanceTicketOnRepair(
        manager,
        libraryId,
        branchId,
        {
          id,
          assetCode,
          name: dto.name.trim(),
          currency: resolvedCurrency,
          vendorName: dto.vendorName?.trim() || null,
        },
        today,
      );
    }

    const saved = await this.readRepository.findById(manager, libraryId, id, branchId);
    if (!saved) throw new ManagerAssetsRegisterNotFoundException('Created asset could not be reloaded.');
    return saved;
  }

  /**
   * Updates any non-immutable metadata field with FOR UPDATE, open-maintenance guard on retire/dispose, and invariant checks.
   */
  async updateAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpdateManagerAssetDto,
    nextStatus: ManagerAssetRegisterStatus | null,
    normalizedDates: { purchaseDate?: string | null; warrantyExpiryDate?: string | null },
    branchId?: string,
  ): Promise<ManagerAssetRegisterUpdateOutcome> {
    const existingRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, asset_code AS asset_code, name, currency, vendor_name, status::text AS status,
              purchase_date::text AS purchase_date, warranty_expiry_date::text AS warranty_expiry_date,
              purchase_cost_minor::text AS purchase_cost_minor, current_book_value_minor::text AS current_book_value_minor
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{
      id: string; branch_id: string; asset_code?: string; name: string; currency?: string; vendor_name?: string | null; status: string;
      purchase_date?: string; warranty_expiry_date?: string | null;
      purchase_cost_minor?: string; current_book_value_minor?: string;
    }>;

    const existing = existingRows[0];
    if (!existing) throw new ManagerAssetsRegisterNotFoundException('Asset not found in tenant/branch scope.');

    if (nextStatus === ManagerAssetRegisterStatus.RETIRED || nextStatus === ManagerAssetRegisterStatus.DISPOSED) {
      await assertNoOpenMaintenanceLogs(manager, libraryId, existing.branch_id, id, 'retire');
    }

    assertAssetAccountingInvariants({
      purchaseDate: normalizedDates.purchaseDate ?? existing.purchase_date,
      warrantyExpiryDate: normalizedDates.warrantyExpiryDate !== undefined ? normalizedDates.warrantyExpiryDate : existing.warranty_expiry_date,
      purchaseCostMinor: dto.purchaseCostMinor ?? existing.purchase_cost_minor ?? '0',
      currentBookValueMinor: dto.currentBookValueMinor ?? existing.current_book_value_minor ?? '0',
    });

    const { sql, params } = buildAssetUpdateSql(libraryId, id, existing.branch_id, dto, nextStatus, normalizedDates);
    await manager.query(sql, params);

    if (nextStatus === ManagerAssetRegisterStatus.UNDER_REPAIR && existing.status !== ManagerAssetRegisterStatus.UNDER_REPAIR) {
      const today = await this.readRepository.resolveTenantBusinessDate(manager, libraryId);
      await ensureInitialMaintenanceTicketOnRepair(manager, libraryId, existing.branch_id, { id, assetCode: existing.asset_code, name: dto.name?.trim() || existing.name, currency: dto.currency ?? existing.currency, vendorName: dto.vendorName !== undefined ? dto.vendorName : existing.vendor_name }, today);
    }

    const updated = await this.readRepository.findById(manager, libraryId, id, existing.branch_id);
    if (!updated) throw new ManagerAssetsRegisterNotFoundException('Updated asset could not be reloaded.');
    return { asset: updated, previousStatus: existing.status, previousName: existing.name };
  }

  /**
   * Soft-deletes an asset after blocking open maintenance logs (409) strictly inside tenant/branch scope.
   */
  async softDeleteAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<ManagerAssetRegisterDeleteOutcome> {
    const locked = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", asset_code AS "assetCode", status::text AS status
         FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branchId: string; assetCode: string; status: string }>;
    if (!locked[0]) throw new ManagerAssetsRegisterNotFoundException('Asset not found in tenant/branch scope.');
    if (
      locked[0].status !== ManagerAssetRegisterStatus.DISPOSED &&
      locked[0].status !== ManagerAssetRegisterStatus.RETIRED
    ) {
      throw new ManagerAssetsRegisterConflictException(
        'Only disposed or retired assets can be deleted. Retire or dispose the asset first.',
      );
    }

    await assertNoOpenMaintenanceLogs(manager, libraryId, locked[0].branchId, id, 'delete');

    const rows = extractReturning<{ id: string; branchId: string; assetCode: string; status: string }>(
      await manager.query(
        `UPDATE public.admin_assets
            SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid
            AND status::text IN ('DISPOSED', 'RETIRED') AND deleted_at IS NULL
          RETURNING id::text AS id, branch_id::text AS "branchId", asset_code AS "assetCode", status::text AS status`,
        [libraryId, id, locked[0].branchId],
      ),
    );
    if (!rows[0]) throw new ManagerAssetsRegisterNotFoundException('Asset not found in tenant/branch scope.');
    return { id: rows[0].id, branchId: rows[0].branchId, assetCode: rows[0].assetCode, previousStatus: rows[0].status };
  }
}
