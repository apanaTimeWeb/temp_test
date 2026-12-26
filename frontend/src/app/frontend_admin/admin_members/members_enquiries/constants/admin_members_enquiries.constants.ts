// RESPONSIBILITY: Static status, source, Kanban style, HTTP status, and skeleton constants for admin_members/members_enquiries.
import { StatusCodes } from 'http-status-codes';

export const ADMIN_MEMBERS_ENQUIRIES_HTTP_STATUS = {
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_MEMBERS_ENQUIRIES_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
export const ADMIN_MEMBERS_ENQUIRIES_SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6'] as const;

export const ADMIN_ENQUIRIES_ENQUIRY_STATUS_VALUES = ['New', 'Visited', 'Interested', 'Converted', 'Lost'] as const;

export type EnquiryStatus = (typeof ADMIN_ENQUIRIES_ENQUIRY_STATUS_VALUES)[number];

export const ADMIN_ENQUIRIES_ENQUIRY_SOURCE_VALUES = [
  'Walk-in',
  'WhatsApp',
  'Referral',
  'Social Media',
  'Phone Call',
  'Google Ads',
  'Instagram',
  'Facebook',
  'Other',
] as const;

export type EnquirySource = (typeof ADMIN_ENQUIRIES_ENQUIRY_SOURCE_VALUES)[number];

export const ADMIN_ENQUIRIES_ENQUIRY_SOURCE_OPTIONS = ADMIN_ENQUIRIES_ENQUIRY_SOURCE_VALUES.map((value) => ({
  value,
  label: value,
}));

export const ADMIN_ENQUIRIES_ENQUIRY_DOT_CLASSES: Record<EnquiryStatus, string> = {
  New: 'bg-primary',
  Visited: 'bg-warning',
  Interested: 'bg-info',
  Converted: 'bg-success',
  Lost: 'bg-danger',
};

export const ADMIN_ENQUIRIES_ENQUIRY_STATUS_FILTERS = ['All', ...ADMIN_ENQUIRIES_ENQUIRY_STATUS_VALUES] as const;

export const ADMIN_ENQUIRIES_ENQUIRY_KANBAN_COLUMNS = [
  { id: 'New', label: 'New', colorClass: 'text-primary-text', dotColor: 'bg-primary', cardClass: 'border-s-4 border-s-primary', badgeClass: 'bg-primary-subtle text-primary-text' },
  { id: 'Visited', label: 'Visited', colorClass: 'text-warning-text', dotColor: 'bg-warning', cardClass: 'border-s-4 border-s-warning', badgeClass: 'bg-warning-bg text-warning-text' },
  { id: 'Interested', label: 'Interested', colorClass: 'text-info-text', dotColor: 'bg-info', cardClass: 'border-s-4 border-s-info', badgeClass: 'bg-info-bg text-info-text' },
  { id: 'Converted', label: 'Converted', colorClass: 'text-success-text', dotColor: 'bg-success', cardClass: 'border-s-4 border-s-success', badgeClass: 'bg-success-bg text-success-text' },
  { id: 'Lost', label: 'Lost', colorClass: 'text-danger-text', dotColor: 'bg-danger', cardClass: 'border-s-4 border-s-danger', badgeClass: 'bg-surface-highlight text-text-secondary' },
] as const satisfies readonly {
  id: EnquiryStatus;
  label: string;
  colorClass: string;
  dotColor: string;
  cardClass: string;
  badgeClass: string;
}[];

export const ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE: Record<EnquiryStatus, string> = {
  New: 'bg-primary-subtle text-primary-text',
  Visited: 'bg-warning-bg text-warning-text',
  Interested: 'bg-info-bg text-info-text',
  Converted: 'bg-success-bg text-success-text',
  Lost: 'bg-surface-highlight text-text-secondary',
};
