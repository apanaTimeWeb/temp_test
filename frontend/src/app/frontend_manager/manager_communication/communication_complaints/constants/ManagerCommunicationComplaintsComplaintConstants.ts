// RESPONSIBILITY: Stable constants, HTTP status codes, and DTO limits for manager communication complaints.

import type { ManagerCommunicationComplaintsComplaintStatus } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

export const MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
} as const;

export const MANAGER_COMMUNICATION_COMPLAINTS_LIMITS = {
  SUBJECT_MAX: 160,
  DESCRIPTION_MAX: 2000,
  CATEGORY_MAX: 64,
  PRIORITY_MAX: 32,
  SEAT_MAX: 32,
  PHONE_MAX: 32,
  RESOLVED_NOTE_MAX: 1000,
  SEARCH_MAX: 100,
  LIST_LIMIT_MAX: 100,
  DEBOUNCE_MS: 300,
  DESCRIPTION_PREVIEW_LEN: 60,
} as const;

export const MANAGER_COMMUNICATION_COMPLAINT_TABS: Array<ManagerCommunicationComplaintsComplaintStatus | 'All'> = [
  'All',
  'Open',
  'In-Progress',
  'Resolved',
];

export const MANAGER_COMPLAINT_STATUS_TO_BACKEND: Record<
  ManagerCommunicationComplaintsComplaintStatus,
  'OPEN' | 'IN_PROGRESS' | 'RESOLVED'
> = {
  Open: 'OPEN',
  'In-Progress': 'IN_PROGRESS',
  Resolved: 'RESOLVED',
};

export const MANAGER_COMPLAINT_CATEGORIES = [
  'Air Conditioning / Cooling',
  'Wi-Fi / Internet Connectivity',
  'Noise / Disturbance in Hall',
  'Cleanliness & Sanitation',
  'Lighting / Electrical Socket',
  'Locker Issue',
  'Seat Cleanliness / Chair Broken',
  'Other Operational Issue',
] as const;

export const MANAGER_COMPLAINT_CATEGORY_FILTERS = [
  { value: 'all', labelKey: 'cat_filter_all' },
  { value: 'AC', labelKey: 'cat_filter_ac' },
  { value: 'WiFi', labelKey: 'cat_filter_wifi' },
  { value: 'Noise', labelKey: 'cat_filter_noise' },
  { value: 'Cleanliness', labelKey: 'cat_filter_cleanliness' },
  { value: 'Facility', labelKey: 'cat_filter_facility' },
  { value: 'Lighting', labelKey: 'cat_filter_lighting' },
] as const;

export const MANAGER_COMPLAINT_QUICK_LOCATION_TAGS = [
  'Seat S-14 (Hall A)',
  'Discussion Room 2',
  'Silent Zone (Row 3)',
  'AC Duct Area (Desk S-08)',
  'Cabin B',
  'Reading Cubicle 5',
] as const;

export const MANAGER_COMPLAINT_PAGE_SIZES = [5, 10, 20, 50] as const;

export const MANAGER_COMPLAINT_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
