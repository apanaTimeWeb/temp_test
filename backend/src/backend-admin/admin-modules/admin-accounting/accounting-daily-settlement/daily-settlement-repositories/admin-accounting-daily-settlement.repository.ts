// RESPONSIBILITY: Thin repository facade preserving DI compatibility over concern-split read/write repositories (Rule 7).
// FLOW: AdminAccountingDailySettlementService -> AdminAccountingDailySettlementRepository -> ReadRepository | WriteRepository

import { Injectable } from '@nestjs/common';

import { AdminAccountingDailySettlementReadRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-read.repository.js';
import { AdminAccountingDailySettlementWriteRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingDailySettlementDomain,
  AdminAccountingDailySettlementKpisDomain,
  AdminAccountingServerCashbookSummary,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import type {
  CreateSettlementInput,
  SettlementAuditLogInput,
  SettlementKpiFilters,
  SettlementListFilters,
  SettlementListResult,
  SettlementOutboxEventInput,
  VerifySettlementInput,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-types/admin-accounting-daily-settlement.types.js';

@Injectable()
export class AdminAccountingDailySettlementRepository {
  private readonly readRepo: AdminAccountingDailySettlementReadRepository;
  private readonly writeRepo: AdminAccountingDailySettlementWriteRepository;

  constructor(
    readRepo?: AdminAccountingDailySettlementReadRepository,
    writeRepo?: AdminAccountingDailySettlementWriteRepository,
  ) {
    this.readRepo = readRepo ?? new AdminAccountingDailySettlementReadRepository();
    this.writeRepo = writeRepo ?? new AdminAccountingDailySettlementWriteRepository();
  }

  /** Checks whether a branch belongs to the tenant library and is active. */
  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return this.readRepo.branchBelongsToLibrary(manager, libraryId, branchId);
  }

  /** Returns the current YYYY-MM-DD business date in the tenant library timezone. */
  async getTenantTodayIso(manager: EntityManager, libraryId: string): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(timezone), ''), 'Asia/Kolkata'))::date::text AS today
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ today?: string }>;
    return rows[0]?.today ? rows[0].today.slice(0, 10) : null;
  }

  /** Serializes sibling shift cashbook reads per branch+date inside the current transaction (FIN-05). */
  async acquireBranchDateLock(manager: EntityManager, libraryId: string, branchId: string, settlementDate: string): Promise<void> {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1 || ':' || $2 || ':' || $3))`, [libraryId, branchId, settlementDate]);
  }

  /** Resolves display name for a verified actor UUID. */
  findActorDisplayName(manager: EntityManager, actorId: string): Promise<string | null> {
    return this.readRepo.findActorDisplayName(manager, actorId);
  }

  /** Resolves linked master_user_id for a staff manager UUID for maker-checker verification (FIN-06). */
  findStaffMasterUserId(manager: EntityManager, libraryId: string, managerId: string): Promise<string | null> {
    return this.readRepo.findStaffMasterUserId(manager, libraryId, managerId);
  }

  /** Lists daily settlements with pagination and filters. */
  listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: SettlementListFilters,
  ): Promise<SettlementListResult> {
    return this.readRepo.listByLibraryId(manager, libraryId, branchId, filters);
  }

  /** Loads a single non-deleted settlement scoped by library and optional branch. */
  getById(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    return this.readRepo.getById(manager, libraryId, settlementId, branchId);
  }

  /** Locks and loads a single settlement inside a DB transaction. */
  getByIdForUpdate(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    return this.readRepo.getByIdForUpdate(manager, libraryId, settlementId, branchId);
  }

  /** Aggregates daily settlement KPIs in the tenant business timezone with per-currency grouping. */
  getKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: SettlementKpiFilters,
  ): Promise<AdminAccountingDailySettlementKpisDomain> {
    return this.readRepo.getKpis(manager, libraryId, branchId, filters);
  }

  /** Derives server-verified cashbook totals from admin_payments and approved cash admin_expenses. */
  getServerCashbookSummary(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    settlementDate: string,
    currency: string,
    client: { openingCashMinor: string | number; cashCollectedMinor: string | number; expensesPaidMinor: string | number; actualHandoverCashMinor: string | number; retainedFloatMinor?: string | number },
  ): Promise<AdminAccountingServerCashbookSummary> {
    return this.readRepo.getServerCashbookSummary(manager, libraryId, branchId, settlementDate, currency, client);
  }

  /** Inserts a new daily settlement record with BigInt server-side balance math. */
  createSettlement(
    manager: EntityManager,
    input: CreateSettlementInput,
  ): Promise<AdminAccountingDailySettlementDomain> {
    return this.writeRepo.createSettlement(manager, input);
  }

  /** Approves or flags discrepancy on a non-approved settlement record. */
  verifySettlement(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    input: VerifySettlementInput,
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    return this.writeRepo.verifySettlement(manager, libraryId, settlementId, input, branchId);
  }

  /** Records a redacted audit log row in the active transaction. */
  insertAuditLog(manager: EntityManager, input: SettlementAuditLogInput): Promise<void> {
    return this.writeRepo.insertAuditLog(manager, input);
  }

  /** Records a durable outbox event in the active transaction. */
  insertOutboxEvent(manager: EntityManager, input: SettlementOutboxEventInput): Promise<void> {
    return this.writeRepo.insertOutboxEvent(manager, input);
  }
}
