// RESPONSIBILITY: Define stable module-owned constants for libraries overview; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_libraries/libraries_overview/constants/SuperadminLibrariesOverviewConstants.ts -> typed constants -> component/hook/config behavior.
/** Authoritative UI vocabulary for the library-management feature. */
export const SUPERADMIN_LIBRARIES_STATUS_VALUES = ['Active', 'Trial', 'Maintenance', 'Suspended', 'Draft'] as const;
/**
 * Defines the public SuperadminLibrariesStatus contract for libraries overview. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 */
export type SuperadminLibrariesStatus = (typeof SUPERADMIN_LIBRARIES_STATUS_VALUES)[number];

export const SUPERADMIN_LIBRARIES_PLAN_VALUES = ['Starter', 'Pro', 'Enterprise', 'Custom', 'Unassigned'] as const;
/**
 * Defines the public SuperadminLibrariesPlan contract for libraries overview. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 */
export type SuperadminLibrariesPlan = (typeof SUPERADMIN_LIBRARIES_PLAN_VALUES)[number];

export const SUPERADMIN_LIBRARIES_TOASTS = {
  UPDATE_SUCCESS: (name: string) => `Updated ${name} successfully.`,
  UPDATE_ERROR: 'Could not update library details. Please try again.',
  STATUS_SUCCESS: 'Library status updated successfully.',
  STATUS_ERROR: 'Could not update library status. Please try again.',
} as const;

export const SUPERADMIN_LIBRARIES_INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;
