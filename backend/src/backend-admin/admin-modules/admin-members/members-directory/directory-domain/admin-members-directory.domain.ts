// RESPONSIBILITY: Pure domain model for enrolled library members (Rule 89).
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryMapper | AdminMembersDirectoryQueryController | AdminMembersDirectoryRepository | +2 more -> admin-members-directory.domain.ts

export interface AdminMembersDirectoryDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly masterUserId: string | null;
  readonly memberCode: string | null;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly planId: string | null;
  readonly shiftId: string | null;
  readonly seatId: string | null;
  readonly lockerId: string | null;
  readonly enquiryId: string | null;
  readonly category: string | null;
  readonly department: string | null;
  readonly status: string;
  readonly feeStatus: string;
  readonly joinDate: string;
  readonly expiryDate: string;
  readonly totalPaidMinor: string;
  readonly dueFeeMinor: string;
  readonly currency: string;
  readonly consecutiveAbsentDays: number;
  readonly createdAt: string;
}

export interface AdminMemberLedgerDomain {
  readonly memberId: string;
  readonly totalPaidMinor: string;
  readonly dueFeeMinor: string;
  readonly currency: string;
  readonly payments: Array<{
    readonly id: string;
    readonly receiptNumber: string;
    readonly date: string;
    readonly amountMinor: string;
    readonly lateFeeMinor: string;
    readonly currency: string;
    readonly mode: string;
    readonly ref: string | null;
    readonly status: string;
    readonly remark: string | null;
  }>;
  readonly incidents: Array<{
    readonly id: string;
    readonly occurredAt: string;
    readonly item: string;
    readonly reason: string;
    readonly status: string;
  }>;
  readonly activities: Array<{
    readonly id: string;
    readonly occurredAt: string;
    readonly category: 'access' | 'billing' | 'admin';
    readonly title: string;
    readonly description: string;
  }>;
}
