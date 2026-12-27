/** Module-owned routes. Student endpoints below are the exact source-backed URL values; mutation contracts remain separately blocked. */
const ROOT = '/frontend_manager/manager_members/members_new_admission' as const;
export const MANAGER_MEMBERS_NEW_ADMISSION_ROUTES = {
  root: ROOT,
  LIST: '/frontend_manager/manager_members/members_directory',
  NEW: '/frontend_manager/manager_members/members_new_admission',
  GROUP: '/frontend_manager/manager_members/members_group_admission',
  ALUMNI: '/frontend_manager/manager_members/members_alumni',
  REFERRALS: '/frontend_manager/manager_members/members_referral_bonus',
  ID_CARD: '/frontend_manager/manager_members/members_id_card_generator',
  ID_CARD_FOR_STUDENT: (smartId: string) => `/frontend_manager/manager_members/members_id_card_generator?${new URLSearchParams({ id: smartId }).toString()}`,
  PAYMENT_PROMISES_FOR_STUDENT: (smartId: string) => `/frontend_manager/manager_finance/finance_payment_promises?${new URLSearchParams({ smartId }).toString()}`,
  DETAIL: (id: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ view: 'profile', id }).toString()}`,
  EDIT: (id: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ view: 'edit', id }).toString()}`,
  COLLECT_FEE_FOR_STUDENT: (smartId: string) => `/frontend_manager/manager_finance/finance_collect_fee?${new URLSearchParams({ id: smartId }).toString()}`,
} as const;
export const MANAGER_MEMBERS_NEW_ADMISSION_API = {
  OPTIONS: '/api/v1/manager/members/new-admission/options',
  OPTIONS_FOR_BRANCH: (branchId: string) => `/api/v1/manager/members/new-admission/options?branchId=${encodeURIComponent(branchId)}`,
  ENQUIRY_PREFILL: (enquiryId: string) => `/api/v1/manager/members/new-admission/enquiries/${encodeURIComponent(enquiryId)}`,
  BRANCH_INFO: '/api/v1/manager/members/new-admission/branch-context',
  VALIDATE_COUPON: (branchId: string, code: string, amountMinor: number) =>
    `/api/v1/manager/members/new-admission/coupons/validate?branchId=${encodeURIComponent(branchId)}&code=${encodeURIComponent(code)}&amountMinor=${Math.max(0, Math.round(amountMinor))}`,
  CREATE: '/api/v1/manager/members/new-admission',
  UPLOAD_PHOTO: (memberId: string) => `/api/v1/manager/members/new-admission/${encodeURIComponent(memberId)}/photo`,
  UPLOAD_DOCUMENT: (memberId: string) => `/api/v1/manager/members/new-admission/${encodeURIComponent(memberId)}/documents`,
} as const;

