// RESPONSIBILITY: Static provisioning defaults and initial wizard states for Create Library Account modal.
import type {
  LibraryBranchCreationItem,
  LibraryMainAdminAccount,
  LibraryOrganizationDetails,
  LibraryProvisioningPlan,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

export const DEFAULT_PROVISIONING_PLAN: LibraryProvisioningPlan = {
  planId: 'plan-pro',
  planName: 'Pro Tier (Standard)',
  maxBranches: 3,
  monthlyFee: 14999,
};

export const INITIAL_ORG_STATE: LibraryOrganizationDetails = {
  libraryName: '',
  libraryCode: '',
  legalBusinessName: '',
  ownerName: '',
  contactNumber: '',
  emailAddress: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
  status: 'Active',
};

export const INITIAL_ADMIN_STATE: LibraryMainAdminAccount = {
  adminName: '',
  adminEmail: '',
  mobileNumber: '',
  loginId: '',
  tempPassword: '',
  role: 'Library Admin',
  passwordSetupMethod: 'secure_invitation_link',
  mfaEnforced: true,
  status: 'Invited',
};

export const INITIAL_BRANCHES_STATE: LibraryBranchCreationItem[] = [
  {
    id: 'br-init-1',
    branchName: '',
    branchCode: '',
    branchAddress: '',
    contactNumber: '',
    branchEmail: '',
    branchManager: '',
    openingDate: new Date().toISOString().split('T')[0],
    workingHours: '06:00 AM - 11:00 PM',
    weeklyHolidays: 'None (Open 7 Days)',
    status: 'Active',
    allowedModules: { lockers: true, members: true, seats: true, finance: true, accounts: true, communication: true },
    capacitySeats: 150,
    hasAirConditioning: true,
    hasLockers: true,
  },
];
