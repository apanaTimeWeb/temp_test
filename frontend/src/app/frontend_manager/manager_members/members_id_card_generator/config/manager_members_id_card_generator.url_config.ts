/** Module-owned routes. Student endpoints below are the exact source-backed URL values; mutation contracts remain separately blocked. */
const ROOT = '/frontend_manager/manager_members/members_id_card_generator' as const;
export const MANAGER_MEMBERS_ID_CARD_GENERATOR_ROUTES = {
  root: ROOT,
  LIST: '/frontend_manager/manager_members/members_directory',
  NEW: '/frontend_manager/manager_members/members_new_admission',
  GROUP: '/frontend_manager/manager_members/members_group_admission',
  ALUMNI: '/frontend_manager/manager_members/members_alumni',
  REFERRALS: '/frontend_manager/manager_members/members_referral_bonus',
  ID_CARD: '/frontend_manager/manager_members/members_id_card_generator',
  /** Compatibility target for legacy admission links. Admission is owned by the new-admission leaf. */
  ADMISSION_PREVIEW: '/frontend_manager/manager_members/members_new_admission',
  DETAIL: (id: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ view: 'profile', id }).toString()}`,
  EDIT: (id: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ view: 'edit', id }).toString()}`,
  COLLECT_FEE_FOR_STUDENT: (smartId: string) => `/frontend_manager/manager_finance/finance_collect_fee?${new URLSearchParams({ id: smartId }).toString()}`,
} as const;
export const MANAGER_MEMBERS_ID_CARD_GENERATOR_API = {
  LIST: '/api/v1/manager/members/id-cards/candidates',
  SHIFTS: '/api/v1/manager/members/id-cards/shifts',
  ISSUED_LIST: '/api/v1/manager/members/id-cards',
  DETAIL: (id: string) => `/api/v1/manager/members/id-cards/${encodeURIComponent(id)}`,
  ISSUE: '/api/v1/manager/members/id-cards',
  RECORD_PRINT: (id: string) => `/api/v1/manager/members/id-cards/${encodeURIComponent(id)}/print`,
} as const;

