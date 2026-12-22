// RESPONSIBILITY: Pure domain-persistence mapper for admin-accounting-daily-settlement (Rule 89).
// FLOW: repository -> AdminAccountingDailySettlementMapper -> AdminAccountingDailySettlementDomain

import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import {
  AdminAccountingDailySettlementRecordEntity,
  type AdminDailySettlementStatus,
  type AdminSettlementDiscrepancyResolution,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.js';

export class AdminAccountingDailySettlementMapper {
  /**
   * Maps a TypeORM settlement entity to its pure domain representation (zero ORM leakage).
   */
  static toDomain(entity: AdminAccountingDailySettlementRecordEntity): AdminAccountingDailySettlementDomain {
    return {
      id: entity.id,
      libraryId: entity.libraryId,
      branchId: entity.branchId,
      settlementDate: entity.settlementDate,
      shiftName: entity.shiftName,
      managerId: entity.managerId,
      managerName: entity.managerName,
      openingCashMinor: String(entity.openingCashMinor),
      cashCollectedMinor: String(entity.cashCollectedMinor),
      upiCollectedMinor: String(entity.upiCollectedMinor),
      expensesPaidMinor: String(entity.expensesPaidMinor),
      expectedClosingCashMinor: String(entity.expectedClosingCashMinor),
      actualHandoverCashMinor: String(entity.actualHandoverCashMinor),
      differenceMinor: String(entity.differenceMinor),
      currency: entity.currency,
      bankDepositSlipUrl: entity.bankDepositSlipUrl,
      bankReferenceNumber: entity.bankReferenceNumber,
      managerNotes: entity.managerNotes,
      adminNotes: entity.adminNotes,
      status: entity.status,
      discrepancyReason: entity.discrepancyReason ?? null,
      resolutionAction: entity.resolutionAction,
      approvedBy: entity.approvedBy,
      approvedAt: entity.approvedAt ? entity.approvedAt.toISOString() : null,
      createdAt: entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt),
    };
  }

  /**
   * Maps a pure domain model back into a detached TypeORM entity shell (Rule 89 symmetry).
   */
  static toEntity(domain: AdminAccountingDailySettlementDomain): AdminAccountingDailySettlementRecordEntity {
    const entity = new AdminAccountingDailySettlementRecordEntity();
    entity.id = domain.id;
    entity.libraryId = domain.libraryId;
    entity.branchId = domain.branchId;
    entity.settlementDate = domain.settlementDate;
    entity.shiftName = domain.shiftName;
    entity.managerId = domain.managerId;
    entity.managerName = domain.managerName;
    entity.openingCashMinor = domain.openingCashMinor;
    entity.cashCollectedMinor = domain.cashCollectedMinor;
    entity.upiCollectedMinor = domain.upiCollectedMinor;
    entity.expensesPaidMinor = domain.expensesPaidMinor;
    entity.expectedClosingCashMinor = domain.expectedClosingCashMinor;
    entity.actualHandoverCashMinor = domain.actualHandoverCashMinor;
    entity.differenceMinor = domain.differenceMinor;
    entity.currency = domain.currency;
    entity.bankDepositSlipUrl = domain.bankDepositSlipUrl;
    entity.bankReferenceNumber = domain.bankReferenceNumber;
    entity.managerNotes = domain.managerNotes;
    entity.adminNotes = domain.adminNotes;
    entity.status = domain.status as AdminDailySettlementStatus;
    entity.discrepancyReason = domain.discrepancyReason ?? null;
    entity.resolutionAction = (domain.resolutionAction ?? null) as AdminSettlementDiscrepancyResolution | null;
    entity.approvedBy = domain.approvedBy;
    entity.approvedAt = domain.approvedAt ? new Date(domain.approvedAt) : null;
    entity.createdAt = new Date(domain.createdAt);
    return entity;
  }
}
