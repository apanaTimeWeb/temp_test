/**
 * Canonical browser route and backend API contracts for admin_members/members_enquiries.
 * Verified 1:1 against admin-members-enquiries-{query,command}.controller.ts (/api/v1/admin/crm).
 * Rule 11: exports strictly ADMIN_MEMBERS_ENQUIRIES_ROUTES and ADMIN_MEMBERS_ENQUIRIES_API only.
 */
export const ADMIN_MEMBERS_ENQUIRIES_ROUTES = {
  ROOT: '/admin/admin_members/members_enquiries',
  ADD: '/admin/admin_members/members_enquiries?view=enquiries%2Fadd',
  DETAIL: (id: string) =>
    `/admin/admin_members/members_enquiries?view=enquiries%2Fdetail&id=${encodeURIComponent(id)}` as const,
  CONVERT_TO_MEMBER: (name: string, phone: string) =>
    `/admin/admin_members/members_directory?view=add&name=${encodeURIComponent(name)}&phone=${encodeURIComponent(phone)}` as const,
} as const;

export const ADMIN_MEMBERS_ENQUIRIES_API = {
  LIST: '/api/v1/admin/crm',
  DETAIL: (id: string) => `/api/v1/admin/crm/${encodeURIComponent(id)}` as const,
  STATUS: (id: string) => `/api/v1/admin/crm/${encodeURIComponent(id)}/status` as const,
  FOLLOW_UPS: (id: string) => `/api/v1/admin/crm/${encodeURIComponent(id)}/follow-ups` as const,
  STAFF_USERS: '/api/v1/admin/crm/staff',
  SHIFTS: '/api/v1/admin/crm/shifts',
} as const;
