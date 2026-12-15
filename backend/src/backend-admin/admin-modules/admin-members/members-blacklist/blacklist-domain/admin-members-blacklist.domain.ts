// RESPONSIBILITY: Pure domain model for member blacklist records (Rule 89).
// FLOW: AdminMembersBlacklistCommandController | AdminMembersBlacklistMapper | AdminMembersBlacklistQueryController | AdminMembersBlacklistRepository | +1 more -> admin-members-blacklist.domain.ts

export interface AdminMembersBlacklistDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly memberId: string | null;
  readonly branchId: string | null;
  readonly branchName?: string;
  readonly studentName: string;
  readonly phone: string;
  readonly reason: string;
  readonly category: string;
  readonly banScope: string;
  readonly banDuration: string;
  readonly blacklistedBy: string;
  readonly blacklistedOn: string | null;
  readonly previousSeat: string | null;
  readonly status: string;
  readonly banValidUntil: string | null;
  readonly incidentDate: string | null;
  readonly incidentLocation: string | null;
  readonly firRefNo: string | null;
  readonly revokedSeat: boolean;
  readonly revokedLocker: boolean;
  readonly blockedBiometric: boolean;
  readonly confiscatedDeposit: boolean;
  readonly incidentNotes: string | null;
  readonly pardonReason: string | null;
  readonly pardonDate: string | null;
  readonly pardonedBy: string | null;
  readonly createdAt: string;
}
