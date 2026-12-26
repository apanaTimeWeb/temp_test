import { MANAGER_CRM_STATUS_VALUES,type ManagerMembersEnquiriesEnquiryStatus,type ManagerMembersEnquiriesKanbanColumn } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';

// Keep UI options, schema validation, and domain status typing on one feature-owned source.
export const MANAGER_CRM_STATUS_OPTIONS: readonly ManagerMembersEnquiriesEnquiryStatus[] = MANAGER_CRM_STATUS_VALUES;
export const MANAGER_CRM_KANBAN_COLUMNS: ManagerMembersEnquiriesKanbanColumn[] = [
  { id: 'New', label: 'New Leads', cardClass: 'crm-col-new' },
  { id: 'Visited', label: 'Visited', cardClass: 'crm-col-visited' },
  { id: 'Interested', label: 'Interested', cardClass: 'crm-col-interested' },
  { id: 'Converted', label: 'Converted', cardClass: 'crm-col-converted' },
  { id: 'Lost', label: 'Lost', cardClass: 'crm-col-lost' },
];

export const MANAGER_CRM_STATUS_BADGE: Record<ManagerMembersEnquiriesEnquiryStatus, string> = {
  New: 'crm-badge--info',
  Visited: 'crm-badge--warning',
  Interested: 'crm-badge--primary',
  Converted: 'crm-badge--success',
  Lost: 'crm-badge--danger',
};

export const MANAGER_CRM_SHIFT_OPTIONS = [
  { id: 'shift_morning', name: 'Morning', time: '6 AM – 12 PM' },
  { id: 'shift_afternoon', name: 'Afternoon', time: '12 PM – 5 PM' },
  { id: 'shift_evening', name: 'Evening', time: '5 PM – 10 PM' },
  { id: 'shift_night', name: 'Night', time: '10 PM – 6 AM' },
  { id: 'shift_full_day', name: 'Full Day', time: '6 AM – 10 PM' },
] as const;

export const MANAGER_CRM_SOURCE_OPTIONS = [
  'Walk-in', 'WhatsApp', 'Referral', 'Social Media', 'Phone Call', 'Google Ads', 'Instagram', 'Facebook', 'Other',
] as const;

export const MANAGER_CRM_DEFAULT_WHATSAPP_TEMPLATES = [
  {
    id: 'demo_pass',
    label: '🎟️ 1-Day Demo Pass',
    text: '🎟️ *{branchName} — 1-DAY FREE TRIAL DEMO PASS*\n\nHello *{name}*,\nThank you for reaching out to {branchName}! We are pleased to offer you a complimentary *1-Day Free Study Pass*.\n\n🏢 *Address:* {branchAddress}\n⏰ *Timings:* {timings}\n📞 *Contact:* {branchPhone}\n\nShow this pass at our reception desk upon arrival!',
  },
  {
    id: 'location_pin',
    label: '📍 Location & Timings',
    text: '📍 *{branchName} — LOCATION & DIRECTIONS*\n\nHello *{name}*,\nHere are the location and timings for {branchName}:\n🏢 *Address:* {branchAddress}\n⏰ *Timings:* {timings}\n📞 *Contact:* {branchPhone}\n\nLooking forward to welcoming you!',
  },
  {
    id: 'demo_session',
    label: 'Free Demo Invite',
    text: 'Hello {name}, thank you for inquiring about seat booking at {branchName}! We have study slots available in your preferred shift. Would you like to visit today for a free demo session?',
  },
  {
    id: 'followup',
    label: 'Visit Follow-up',
    text: 'Hi {name}, following up on your recent visit to {branchName}! Let us know if you would like to confirm your membership this week.',
  },
  {
    id: 'fee_offer',
    label: 'Special Fee Offer',
    text: 'Dear {name}, ask our front desk about current multi-month plan offers at {branchName}. Reply here to secure your preferred seat and shift.',
  },
] as const;
