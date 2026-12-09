// RESPONSIBILITY: Pure domain model for tenant membership plans (Rule 89).
export interface AdminMembersPlanDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly priceMinor: string;
  readonly currency: string;
  readonly durationLabel: string;
  readonly durationDays: number;
  readonly features: string[];
  readonly shiftRatesMinor: Record<string, number> | null;
  readonly multiShiftDiscount: string | null;
  readonly branchApplicability: string | null;
  readonly status: string;
  readonly createdAt: string;
}
