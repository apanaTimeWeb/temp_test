import type { ManagerCommunicationComplaintsComplaintStatus } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

/** Stable status filters for the complaints feature. */
export const MANAGER_COMMUNICATION_COMPLAINT_TABS: Array<ManagerCommunicationComplaintsComplaintStatus | 'All'> = ['All', 'Open', 'In-Progress', 'Resolved'];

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

export const MANAGER_COMPLAINT_QUICK_LOCATION_TAGS = [
  'Seat S-14 (Hall A)',
  'Discussion Room 2',
  'Silent Zone (Row 3)',
  'AC Duct Area (Desk S-08)',
  'Cabin B',
  'Reading Cubicle 5',
] as const;
