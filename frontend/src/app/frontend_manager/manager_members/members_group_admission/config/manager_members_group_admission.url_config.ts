/** Module-owned routes. Student endpoints below are the exact source-backed URL values; mutation contracts remain separately blocked. */
const ROOT = '/frontend_manager/manager_members/members_group_admission' as const;
export const MANAGER_MEMBERS_GROUP_ADMISSION_ROUTES = {
  root: ROOT,
  LIST: '/frontend_manager/manager_members/members_directory',
  NEW: '/frontend_manager/manager_members/members_new_admission',
  GROUP: '/frontend_manager/manager_members/members_group_admission',
  ALUMNI: '/frontend_manager/manager_members/members_alumni',
  REFERRALS: '/frontend_manager/manager_members/members_referral_bonus',
  ID_CARD: '/frontend_manager/manager_members/members_id_card_generator',
  DETAIL: (id: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ view: 'profile', id }).toString()}`,
  EDIT: (id: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ view: 'edit', id }).toString()}`,
} as const;
export const MANAGER_MEMBERS_GROUP_ADMISSION_API = {
  LIST: '/api/v1/manager/members/group-admission',
  DETAIL: (id: string) => `/api/v1/manager/members/group-admission/${encodeURIComponent(id)}`,
  GROUPS: '/api/v1/manager/members/group-admission',
  OPTIONS: '/api/v1/manager/members/group-admission/options',
  BRANCH_INFO: '/api/v1/manager/members/group-admission/branch-context',
} as const;

