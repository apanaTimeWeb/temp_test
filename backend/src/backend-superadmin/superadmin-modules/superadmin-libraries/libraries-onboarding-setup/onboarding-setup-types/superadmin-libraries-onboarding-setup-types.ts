// RESPONSIBILITY: Pure TypeScript contracts for libraries-onboarding-setup (Rule 4).
// FLOW: Domain/DTO/Mappers -> superadmin-libraries-onboarding-setup-types.ts -> ORM-free data contracts.

export interface OnboardingShiftItem {
  readonly name: string;
  readonly start: string;
  readonly end: string;
}

export interface OnboardingPlanItem {
  readonly name: string;
  readonly days: number;
  readonly price: number;
}

export interface OnboardingSetupDomainRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly currentStep: number;
  readonly completedSteps: readonly number[];
  readonly skipped: boolean;
  readonly completed: boolean;
  readonly revision: number;
}
