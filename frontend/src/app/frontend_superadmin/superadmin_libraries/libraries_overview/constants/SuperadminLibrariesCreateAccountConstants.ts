// RESPONSIBILITY: Clean initial wizard states for Create Library Account modal (zero hardcoded plans or fake demo defaults — Rule 3B.1).
import type {
  LibraryMainAdminAccount,
  LibraryOrganizationDetails,
  LibraryPlanSelectionState,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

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
  country: 'IN',
  taxRegistrationNumber: '',
  website: '',
  timeZone: 'Asia/Kolkata',
  status: 'Active',
};

export const INITIAL_ADMIN_STATE: LibraryMainAdminAccount = {
  adminName: '',
  adminEmail: '',
  mobileNumber: '',
  tempPassword: '',
  role: 'Library Admin',
  mfaEnforced: true,
  status: 'Active',
};

export const INITIAL_PLAN_SELECTION_STATE: LibraryPlanSelectionState = {
  planId: '',
  billingCycle: 'MONTHLY',
  isTrial: false,
};
