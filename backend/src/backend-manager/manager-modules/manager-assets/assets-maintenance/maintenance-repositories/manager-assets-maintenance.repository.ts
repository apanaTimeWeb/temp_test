// RESPONSIBILITY: Concern-split transactional write repository for manager asset maintenance logs (Rules 7, 0G, 41, 95).
// FLOW: ManagerAssetsMaintenanceService -> ManagerAssetsMaintenanceRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY,
  MANAGER_ASSET_STATUS_OPERATIONAL,
  MANAGER_ASSET_STATUS_UNDER_REPAIR,
  MANAGER_ASSET_TERMINAL_STATUSES,
  ManagerAssetMaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import {
  ManagerAssetsMaintenanceConflictException,
  ManagerAssetsMaintenanceNotFoundException,
  ManagerAssetsMaintenanceValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';
import { ManagerAssetsMaintenanceReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type { CreateManagerAssetMaintenanceDto } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import type {
  ManagerAssetMaintenanceDeleteOutcome,
  ManagerAssetMaintenanceUpdateOutcome,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

import type {
  ManagerAssetMaintenanceExpenseModeInput,
  ManagerAssetMaintenancePgExpenseMode,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const normalizeExpenseMode = (raw?: ManagerAssetMaintenanceExpenseModeInput): ManagerAssetMaintenancePgExpenseMode => {
  const upper = raw?.trim().toUpperCase();
  if (!upper) {
    throw new ManagerAssetsMaintenanceValidationException('Payment mode is required when completing a paid maintenance ticket.');
  }
  if (upper === 'BANK_TRANSFER' || upper === 'BANK') return 'BANK';
  if (upper === 'UPI' || upper === 'CARD' || upper === 'CASH') return upper;
  throw new ManagerAssetsMaintenanceValidationException(`Unsupported expense payment mode: ${upper}`);
};
const extractReturning = <T>(raw: unknown): T[] => (!Array.isArray(raw) ? [] : ((Array.isArray(raw[0]) ? raw[0] : raw) as T[]));

/** [Scope: TENANT_DB] Transactional writes on manager_asset_maintenance_logs, admin_assets, and admin_expenses. */
@Injectable()
export class ManagerAssetsMaintenanceRepository {
  constructor(private readonly readRepository: ManagerAssetsMaintenanceReadRepository) {}

  /** Creates a maintenance ticket and transitions a non-terminal asset to UNDER_REPAIR inside the active transaction. */
  async createLog(
    manager: EntityManager, libraryId: string, reportedDate: string, scheduledDate: string | null,
    dto: CreateManagerAssetMaintenanceDto, branchId?: string,
  ): Promise<ManagerAssetMaintenanceDomain> {
    const assetRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, currency, status::text AS status FROM public.admin_assets
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, dto.assetId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; currency: string; status: string }>;

    const asset = assetRows[0];
    if (!asset) throw new ManagerAssetsMaintenanceNotFoundException('Asset not found in tenant/branch scope.');
    if (MANAGER_ASSET_TERMINAL_STATUSES.has(asset.status)) {
      throw new ManagerAssetsMaintenanceConflictException('ASSET_TERMINAL', 'Cannot log maintenance on a retired or disposed asset.');
    }

    const id = randomUUID();
    const priority = dto.priority ?? 'ROUTINE';
    const maintenanceType = dto.maintenanceType ?? 'PREVENTIVE';
    // FIN-09: Preserve explicit autoPostToExpenses flag even when initial costMinor === 0; only flip asset UNDER_REPAIR when work starts (IN_PROGRESS).
    const autoPostToExpenses = dto.autoPostToExpenses === true;
    const expensePaymentSource = autoPostToExpenses ? (dto.expensePaymentSource ?? 'PETTY_CASH') : null;
    await manager.query(
      `INSERT INTO public.manager_asset_maintenance_logs (id, library_id, branch_id, asset_id, issue, reported_date, scheduled_date, vendor_name, cost_minor, currency, status, priority, maintenance_type, auto_post_to_expenses, expense_payment_source)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6::date, $7::date, $8, $9::bigint, $10, $11::public.manager_asset_maintenance_logs_status_enum, $12, $13, $14::boolean, $15)`,
      [id, libraryId, asset.branch_id, asset.id, dto.issue.trim(), reportedDate, scheduledDate, dto.vendorName?.trim() || null, String(dto.costMinor ?? 0), asset.currency || MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY, ManagerAssetMaintenanceStatus.PENDING, priority, maintenanceType, autoPostToExpenses, expensePaymentSource],
    );

    const saved = await this.readRepository.findById(manager, libraryId, id, asset.branch_id);
    if (!saved) throw new ManagerAssetsMaintenanceNotFoundException('Created maintenance log could not be reloaded.');
    return saved;
  }

  /** Updates maintenance ticket status, blocks COMPLETED re-opening, respects autoPostToExpenses/isPettyCashRequest, and restores asset. */
  async updateStatus(
    manager: EntityManager, libraryId: string, id: string, nextStatus: ManagerAssetMaintenanceStatus,
    costMinor: number | undefined, actorId: string, today: string, branchId?: string,
    mode?: ManagerAssetMaintenanceExpenseModeInput,
    options?: { autoPostToExpenses?: boolean; isPettyCashRequest?: boolean },
  ): Promise<ManagerAssetMaintenanceUpdateOutcome> {
    const refRows = (await manager.query(`SELECT asset_id::text AS asset_id, branch_id::text AS branch_id FROM public.manager_asset_maintenance_logs WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL`, [libraryId, id, branchId ?? null])) as Array<{ asset_id: string; branch_id: string }>;
    if (!refRows[0]) throw new ManagerAssetsMaintenanceNotFoundException('Maintenance log not found in tenant/branch scope.');
    await manager.query(`SELECT id FROM public.admin_assets WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL FOR UPDATE`, [libraryId, refRows[0].asset_id, refRows[0].branch_id]);
    const rows = (await manager.query(`SELECT id::text AS id, branch_id::text AS branch_id, asset_id::text AS asset_id, expense_id::text AS expense_id, issue, vendor_name, cost_minor::text AS cost_minor, currency, status::text AS status, auto_post_to_expenses AS "autoPostToExpenses", expense_payment_source AS "expensePaymentSource" FROM public.manager_asset_maintenance_logs WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL FOR UPDATE`, [libraryId, id, branchId ?? null])) as Array<{ id: string; branch_id: string; asset_id: string; expense_id: string | null; issue: string; vendor_name: string | null; cost_minor: string; currency: string; status: string; autoPostToExpenses?: boolean | null; expensePaymentSource?: string | null }>;

    const log = rows[0];
    if (!log) throw new ManagerAssetsMaintenanceNotFoundException('Maintenance log not found in tenant/branch scope.');
    if (log.status === ManagerAssetMaintenanceStatus.COMPLETED) {
      throw new ManagerAssetsMaintenanceConflictException('ALREADY_COMPLETED', 'Completed maintenance log cannot be modified.');
    }

    const finalCostBi = costMinor !== undefined ? BigInt(costMinor) : BigInt(log.cost_minor || '0');
    let expenseId = log.expense_id;
    let createdExpenseId: string | null = null;

    const shouldAutoPost = options?.autoPostToExpenses !== undefined ? options.autoPostToExpenses : (log.autoPostToExpenses !== false);
    const isPettyCash = options?.isPettyCashRequest !== undefined ? options.isPettyCashRequest : (log.expensePaymentSource === 'PETTY_CASH');
    const trimmedActor = actorId.trim();
    const isUuidActor = UUID_RE.test(trimmedActor);
    let actorLabel = trimmedActor.slice(0, 120) || 'System';
    if (nextStatus === ManagerAssetMaintenanceStatus.IN_PROGRESS) {
      // FIN-09: Flip non-terminal asset to UNDER_REPAIR only when ticket moves to active IN_PROGRESS work.
      await manager.query(
        `UPDATE public.admin_assets SET status = $3::public.admin_assets_status_enum, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND status::text NOT IN ('DISPOSED', 'RETIRED') AND deleted_at IS NULL`,
        [libraryId, log.asset_id, MANAGER_ASSET_STATUS_UNDER_REPAIR, log.branch_id],
      );
    }
    if (nextStatus === ManagerAssetMaintenanceStatus.COMPLETED) {
      if (finalCostBi > 0n && !expenseId && shouldAutoPost) {
        if (isUuidActor) {
          const userRows = (await manager.query(`SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [trimmedActor])) as Array<{ name?: string | null }>;
          if (userRows[0]?.name) actorLabel = userRows[0].name.slice(0, 120);
        }
        const paidByValue = isUuidActor ? actorLabel : 'System';
        const requestedByValue = isUuidActor ? trimmedActor : null;
        const resolvedMode = normalizeExpenseMode(mode);
        expenseId = randomUUID();
        createdExpenseId = expenseId;
        const voucherNo = `EXP-${today.replaceAll('-', '').slice(0, 8)}-${randomBytes(3).toString('hex').toUpperCase()}`;
        const desc = `Asset maintenance: ${log.issue}`.slice(0, 255);
        const catRows = (await manager.query(`SELECT id::text AS id FROM public.admin_expense_categories WHERE library_id = $1::uuid AND LOWER(name) = 'maintenance' AND deleted_at IS NULL LIMIT 1`, [libraryId])) as Array<{ id?: string }>;
        const categoryId = catRows[0]?.id ?? null;
        await manager.query(
          `INSERT INTO public.admin_expenses (id, library_id, branch_id, expense_date, category_id, category_name, description, amount_minor, currency, paid_by, mode, vendor_name, voucher_no, requested_by, is_petty_cash_request, status, revision)
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $12::uuid, 'Maintenance', $5, $6::bigint, $7, $8, $13::public.admin_expenses_mode_enum, $9, $10, $11, $14::boolean, 'PENDING_APPROVAL'::public.admin_expenses_status_enum, 0)`,
          [expenseId, libraryId, log.branch_id, today, desc, finalCostBi.toString(), log.currency || MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY, paidByValue, log.vendor_name ? log.vendor_name.slice(0, 120) : null, voucherNo, requestedByValue, categoryId, resolvedMode, isPettyCash],
        );
      }
      if ((await this.readRepository.countOpenTicketsForAsset(manager, libraryId, log.asset_id, id)) === 0) {
        await manager.query(`UPDATE public.admin_assets SET status = $3::public.admin_assets_status_enum, last_service_date = $4::date, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $5::uuid AND status::text NOT IN ('DISPOSED', 'RETIRED') AND deleted_at IS NULL`, [libraryId, log.asset_id, MANAGER_ASSET_STATUS_OPERATIONAL, today, log.branch_id]);
      }
    }

    await manager.query(`UPDATE public.manager_asset_maintenance_logs SET status = $3::public.manager_asset_maintenance_logs_status_enum, cost_minor = $4::bigint, expense_id = $5::uuid, completed_date = CASE WHEN $3::text = 'COMPLETED' THEN $6::date ELSE completed_date END, updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $7::uuid AND deleted_at IS NULL`, [libraryId, id, nextStatus, finalCostBi.toString(), expenseId, today, log.branch_id]);

    const updated = await this.readRepository.findById(manager, libraryId, id, log.branch_id);
    if (!updated) throw new ManagerAssetsMaintenanceNotFoundException('Updated maintenance log could not be reloaded.');
    return { log: updated, previousStatus: log.status, createdExpenseId };
  }

  /**
   * Soft-deletes a maintenance log strictly scoped by libraryId and optional/forced branchId.
   */
  async softDeleteLog(
    manager: EntityManager, libraryId: string, id: string, branchId?: string,
  ): Promise<ManagerAssetMaintenanceDeleteOutcome> {
    const locked = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", asset_id::text AS "assetId", expense_id::text AS "expenseId", status::text AS status
         FROM public.manager_asset_maintenance_logs
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branchId: string; assetId: string; expenseId?: string | null; status: string }>;
    if (!locked[0]) throw new ManagerAssetsMaintenanceNotFoundException('Maintenance log not found in tenant/branch scope.');
    if (locked[0].status === ManagerAssetMaintenanceStatus.COMPLETED) {
      throw new ManagerAssetsMaintenanceConflictException('ALREADY_COMPLETED', 'Completed maintenance log cannot be deleted.');
    }
    if (locked[0].expenseId) {
      throw new ManagerAssetsMaintenanceConflictException('CONFLICT', 'Maintenance log with a linked expense voucher cannot be deleted.');
    }
    const rows = extractReturning<{ id: string; branchId: string; assetId: string; status: string }>(
      await manager.query(
        `UPDATE public.manager_asset_maintenance_logs SET deleted_at = NOW(), updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND status::text <> 'COMPLETED' AND expense_id IS NULL AND deleted_at IS NULL
          RETURNING id::text AS id, branch_id::text AS "branchId", asset_id::text AS "assetId", status::text AS status`,
        [libraryId, id, locked[0].branchId],
      ),
    );
    if (!rows[0]) throw new ManagerAssetsMaintenanceConflictException('ALREADY_COMPLETED', 'Maintenance log status changed concurrently.');
    const outcome = { id: rows[0].id, branchId: rows[0].branchId, assetId: rows[0].assetId, previousStatus: rows[0].status };
    if ((await this.readRepository.countOpenTicketsForAsset(manager, libraryId, outcome.assetId)) === 0) {
      await manager.query(
        `UPDATE public.admin_assets SET status = $3::public.admin_assets_status_enum, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND status::text = $5::text AND deleted_at IS NULL`,
        [libraryId, outcome.assetId, MANAGER_ASSET_STATUS_OPERATIONAL, outcome.branchId, MANAGER_ASSET_STATUS_UNDER_REPAIR],
      );
    }
    return outcome;
  }
}
