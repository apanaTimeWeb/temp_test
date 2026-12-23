// FLOW: Feature source -> superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes.ts -> typed creation contract -> component consumers.
/** Responsibility: Superadmin Library Creation Types; defines live DB plan option, org, admin, and real provisioning receipt contracts. */

export type LibraryCreateStatus = 'Active' | 'Trial' | 'Maintenance' | 'Suspended';
export type LibraryCreateBillingCycle = 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY';

export interface LibraryOrganizationDetails {
  libraryName: string;
  libraryCode: string;
  legalBusinessName: string;
  ownerName: string;
  contactNumber: string;
  emailAddress: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  taxRegistrationNumber?: string;
  website?: string;
  timeZone: string;
  status: LibraryCreateStatus;
}

export interface LibraryMainAdminAccount {
  adminName: string;
  adminEmail: string;
  mobileNumber: string;
  tempPassword?: string;
  role: 'Library Admin';
  mfaEnforced: boolean;
  status: 'Active';
}

export interface LibraryPlanModuleItem {
  readonly moduleId: string;
  readonly name: string;
  readonly domain: string;
  readonly isCore: boolean;
}

export interface LibraryPlanOption {
  readonly id: string;
  readonly name: string;
  readonly tierType: string | null;
  readonly normalizedTier: 'Starter' | 'Professional' | 'Enterprise';
  readonly currency: string;
  readonly monthlyMinor: string;
  readonly halfYearlyMinor: string | null;
  readonly yearlyMinor: string | null;
  readonly branchLimit: number | null;
  readonly memberLimit: number | null;
  readonly adminLimit: number | null;
  readonly staffLimit: number | null;
  readonly seatLimit: number | null;
  readonly lockerLimit: number | null;
  readonly freeTrial: boolean;
  readonly trialDays: number | null;
  readonly isPopular: boolean;
  readonly adminModules: Readonly<{
    readonly enabled: readonly LibraryPlanModuleItem[];
    readonly locked: readonly LibraryPlanModuleItem[];
  }>;
  readonly managerModules: Readonly<{
    readonly enabled: readonly LibraryPlanModuleItem[];
    readonly locked: readonly LibraryPlanModuleItem[];
  }>;
}

export interface LibraryPlanSelectionState {
  planId: string;
  billingCycle: LibraryCreateBillingCycle;
  isTrial: boolean;
}

export interface LibraryBranchCreationItem {
  id: string;
  branchName: string;
  branchCode: string;
  branchAddress: string;
  contactNumber: string;
  branchEmail: string;
  branchManager: string;
  openingDate: string;
  workingHours: string;
  weeklyHolidays: string;
  logoUrl?: string;
  status: 'Active' | 'Setup' | 'Maintenance';
  allowedModules: {
    lockers: boolean;
    members: boolean;
    seats: boolean;
    finance: boolean;
    accounts: boolean;
    communication: boolean;
  };
  capacitySeats: number;
  hasAirConditioning: boolean;
  hasLockers: boolean;
}

export interface LibraryProvisioningResult {
  readonly libraryId: string;
  readonly libraryCode: string;
  readonly libraryName: string;
  readonly status: string;
  readonly planName: string;
  readonly billingCycle: LibraryCreateBillingCycle;
  readonly isTrial: boolean;
  readonly adminCreated: boolean;
  readonly adminEmail: string;
  readonly adminUsername?: string;
  readonly adminStatus: 'Active';
  readonly adminError?: string;
}
