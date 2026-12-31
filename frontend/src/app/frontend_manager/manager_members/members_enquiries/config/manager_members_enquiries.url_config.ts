/** Canonical URL contract for the manager members-enquiries leaf module. */
const ROOT = '/frontend_manager/manager_members/members_enquiries' as const;
const API_ROOT = '/api/v1/manager/members/enquiries' as const;
const managerMembersEnquiriesView = (view: string, params: Record<string, string> = {}) =>
  `${ROOT}?${new URLSearchParams({ view, ...params }).toString()}` as const;

export const MANAGER_MEMBERS_ENQUIRIES_ROUTES = {
  root: ROOT,
  ROOT,
  LIST: managerMembersEnquiriesView('enquiries'),
  ADD: managerMembersEnquiriesView('add'),
  DETAIL: (id: string) => managerMembersEnquiriesView('detail', { id }),
  /** Canonical destination for converting an enquiry into admission without exposing name/phone PII in the URL. */
  ADMISSION_CONVERSION: (enquiryId?: string) =>
    enquiryId
      ? `/frontend_manager/manager_members/members_new_admission?enquiryId=${encodeURIComponent(enquiryId)}`
      : '/frontend_manager/manager_members/members_new_admission',
  NEW_ADMISSION: '/frontend_manager/manager_members/members_new_admission',
} as const;

/** Existing source-backed API-relative paths only; write operations remain fail-closed. */
export const MANAGER_MEMBERS_ENQUIRIES_API = {
  LIST: API_ROOT,
  DETAIL: (id: string) => `${API_ROOT}/${encodeURIComponent(id)}`,
  STATUS: (id: string) => `${API_ROOT}/${encodeURIComponent(id)}/status`,
  FOLLOW_UPS: (id: string) => `${API_ROOT}/${encodeURIComponent(id)}/follow-ups`,
  DELETE: (id: string) => `${API_ROOT}/${encodeURIComponent(id)}`,
  BULK_DELETE: `${API_ROOT}/bulk-delete`,
  BRANCH_INFO: '/api/v1/manager/members/enquiries/branch-context',
  SHIFTS: '/api/v1/manager/members/enquiries/shifts',
} as const;
