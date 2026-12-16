// RESPONSIBILITY: Parameterized SQL repository for manager asset maintenance logs (manager_asset_maintenance_logs + admin_assets + admin_expenses).
// FLOW: ManagerAssetsMaintenanceService -> ManagerAssetsMaintenanceRepository -> PostgreSQL (manager_asset_maintenance_logs, admin_assets, admin_expenses)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAssetsMaintenanceNotFoundException } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type {
  CreateManagerAssetMaintenanceDto,
  ManagerAssetsMaintenanceQueryDto,
  UpdateManagerAssetMaintenanceStatusDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';

/**
 * [Scope: TENANT_DB] manager-assets-maintenance.repository implementation.
 */
@Injectable()
export class ManagerAssetsMaintenanceRepository {
  async listLogs(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ManagerAssetMaintenanceDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `l.library_id = $1::uuid AND l.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (query.status) {
      params.push(query.status);
      where += ` AND l.status = $${params.length}`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        l.id, l.branch_id AS "branchId", l.asset_id AS "assetId",
        a.asset_code AS "assetCode", a.name AS "assetName",
        a.location_within_branch AS "locationWithinBranch",
        l.expense_id AS "expenseId", l.issue,
        l.reported_date::text AS "reportedDate",
        l.scheduled_date::text AS "scheduledDate",
        l.completed_date::text AS "completedDate",
        l.vendor_name AS "vendorName",
        l.cost_minor::double precision AS "costMinor",
        l.currency, l.status
       FROM public.manager_asset_maintenance_logs l
       JOIN public.admin_assets a ON a.id = l.asset_id AND a.library_id = l.library_id AND a.deleted_at IS NULL
      WHERE ${where}
      ORDER BY l.reported_date DESC, l.created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerAssetMaintenanceDomain[];

    return rows;
  }

  private async findLogById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerAssetMaintenanceDomain> {
    const rows = (await manager.query(
      `SELECT
        l.id, l.branch_id AS "branchId", l.asset_id AS "assetId",
        a.asset_code AS "assetCode", a.name AS "assetName",
        a.location_within_branch AS "locationWithinBranch",
        l.expense_id AS "expenseId", l.issue,
        l.reported_date::text AS "reportedDate",
        l.scheduled_date::text AS "scheduledDate",
        l.completed_date::text AS "completedDate",
        l.vendor_name AS "vendorName",
        l.cost_minor::double precision AS "costMinor",
        l.currency, l.status
       FROM public.manager_asset_maintenance_logs l
       JOIN public.admin_assets a ON a.id = l.asset_id AND a.library_id = l.library_id AND a.deleted_at IS NULL
      WHERE l.library_id = $1::uuid AND l.id = $2::uuid AND l.deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerAssetMaintenanceDomain[];
    const row = rows[0];
    if (!row) throw new ManagerAssetsMaintenanceNotFoundException('Maintenance log not found');
    return row;
  }

  async createLog(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerAssetMaintenanceDto,
  ): Promise<ManagerAssetMaintenanceDomain> {
    const assetRows = (await manager.query(
      `SELECT id, branch_id, currency FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.assetId],
    )) as Array<{ id: string; branch_id: string; currency: string }>;

    const asset = assetRows[0];
    if (!asset) throw new ManagerAssetsMaintenanceNotFoundException('Asset not found');

    const id = randomUUID();
    const today = new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.manager_asset_maintenance_logs (
        id, library_id, branch_id, asset_id, issue, reported_date, scheduled_date, vendor_name, cost_minor, currency, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6::date, $7::date, $8, $9::bigint, $10, 'PENDING')`,
      [
        id,
        libraryId,
        asset.branch_id,
        asset.id,
        dto.issue.trim(),
        today,
        dto.scheduledDate ? dto.scheduledDate.slice(0, 10) : null,
        dto.vendorName?.trim() ?? null,
        dto.costMinor ?? 0,
        asset.currency || 'INR',
      ],
    );

    await manager.query(
      `UPDATE public.admin_assets SET status = 'UNDER_MAINTENANCE', updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, asset.id],
    );

    return this.findLogById(manager, libraryId, id);
  }

  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpdateManagerAssetMaintenanceStatusDto,
  ): Promise<ManagerAssetMaintenanceDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id, asset_id, expense_id, issue, vendor_name, cost_minor::text, currency
         FROM public.manager_asset_maintenance_logs
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{
      id: string;
      branch_id: string;
      asset_id: string;
      expense_id: string | null;
      issue: string;
      vendor_name: string | null;
      cost_minor: string;
      currency: string;
    }>;

    const log = rows[0];
    if (!log) throw new ManagerAssetsMaintenanceNotFoundException('Maintenance log not found');

    const today = new Date().toISOString().slice(0, 10);
    const parsedCost = Number(log.cost_minor);
    const finalCost = dto.costMinor ?? (Number.isFinite(parsedCost) ? parsedCost : 0);
    let expenseId = log.expense_id;

    if (dto.status === 'COMPLETED') {
      if (finalCost > 0 && !expenseId) {
        expenseId = randomUUID();
        await manager.query(
          `INSERT INTO public.admin_expenses (
            id, library_id, branch_id, expense_date, category_name, description, amount_minor,
            currency, paid_by, mode, vendor_name, status
          ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, 'Maintenance', $5, $6::bigint, $7, 'Manager', 'CASH', $8, 'PENDING_APPROVAL')`,
          [
            expenseId,
            libraryId,
            log.branch_id,
            today,
            `Asset maintenance: ${log.issue}`,
            finalCost,
            log.currency || 'INR',
            log.vendor_name,
          ],
        );
      }

      await manager.query(
        `UPDATE public.admin_assets
            SET status = 'WORKING', last_service_date = $3::date, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, log.asset_id, today],
      );
    }

    await manager.query(
      `UPDATE public.manager_asset_maintenance_logs
          SET status = $3,
              cost_minor = $4::bigint,
              expense_id = $5::uuid,
              completed_date = CASE WHEN $3 = 'COMPLETED' THEN $6::date ELSE completed_date END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id, dto.status, finalCost, expenseId, today],
    );

    return this.findLogById(manager, libraryId, id);
  }

  async listAssetOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<Array<{ id: string; name: string; category: string; locationWithinBranch: string | null; status: string }>> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    return (await manager.query(
      `SELECT id, name, category, location_within_branch AS "locationWithinBranch", status
         FROM public.admin_assets
        WHERE ${where}
        ORDER BY name ASC
        LIMIT 200`,
      params,
    )) as Array<{ id: string; name: string; category: string; locationWithinBranch: string | null; status: string }>;
  }

  async softDeleteLog(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<{ id: string; deleted: boolean }> {
    const raw = await manager.query(
      `UPDATE public.manager_asset_maintenance_logs
          SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    );
    const updated = (Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ id: string }>;
    if (!updated[0]) throw new ManagerAssetsMaintenanceNotFoundException('Maintenance log not found');
    return { id: updated[0].id, deleted: true };
  }
}
