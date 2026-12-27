// RESPONSIBILITY: Internal TypeScript contracts for ID card actor scope, SQL rows, and candidate DTOs.
// FLOW: controllers | services | repositories | mappers -> manager-members-id-card-generator.types.ts

export interface ManagerIdCardActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerIdCardSqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly member_name: string;
  readonly member_code: string | null;
  readonly phone: string;
  readonly shift_name: string | null;
  readonly seat_code: string | null;
  readonly card_number: string;
  readonly qr_payload: string;
  readonly template_code: string;
  readonly issued_date: string;
  readonly expiry_date: string | null;
  readonly print_count: number;
  readonly status: string;
}

export interface ManagerIdCardCandidateSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly smartId: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly status: string;
  readonly joined: string;
  readonly expiryDate: string | null;
  readonly college: string | null;
  readonly shift: string;
  readonly seat: string;
  readonly locker: string | null;
  readonly branch: string;
  readonly brandName: string | null;
  readonly wifiSsid: string | null;
  readonly wifiPassword: string | null;
  readonly wifiConfigured?: boolean;
  readonly helpdeskPhone: string | null;
  readonly emergencyPhone: string | null;
  readonly plan: string;
  readonly dueMinor: string;
  readonly currency: string;
  readonly cardId: string | null;
  readonly cardNumber: string | null;
  readonly qrPayload: string | null;
  readonly cardStatus: string | null;
  readonly printCount: number;
  readonly photoUrl?: string | null;
}

export interface ManagerIdCardCandidateDto {
  readonly id: string;
  readonly branchId: string;
  readonly smartId: string;
  readonly name: string;
  readonly phone: string | null;
  readonly status: string;
  readonly joined: string;
  readonly expiryDate: string | null;
  readonly college: string | null;
  readonly shift: string;
  readonly seat: string;
  readonly locker: string | null;
  readonly branch: string;
  readonly brandName: string | null;
  readonly wifiSsid: string | null;
  readonly wifiPassword: string | null;
  readonly wifiConfigured?: boolean;
  readonly helpdeskPhone: string | null;
  readonly emergencyPhone: string | null;
  readonly plan: string;
  readonly dueMinor: number;
  readonly currency: string;
  readonly cardId: string | null;
  readonly cardNumber: string | null;
  readonly qrPayload: string | null;
  readonly cardStatus: string | null;
  readonly printCount: number;
  readonly photoUrl?: string | null;
}

export interface ManagerIdCardListFilters {
  readonly branchId?: string;
  readonly memberId?: string;
  readonly page?: number;
  readonly limit?: number;
}
