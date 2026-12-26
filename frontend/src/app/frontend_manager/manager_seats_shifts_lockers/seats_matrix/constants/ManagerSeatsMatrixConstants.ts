export const SHIFT_TABS = [
  { value: 'All', labelKey: 'shift_tab_all' },
  { value: 'Morning', labelKey: 'shift_tab_morning' },
  { value: 'Afternoon', labelKey: 'shift_tab_afternoon' },
  { value: 'Evening', labelKey: 'shift_tab_evening' },
  { value: 'Night', labelKey: 'shift_tab_night' },
  { value: 'Full Day', labelKey: 'shift_tab_full_day' },
] as const;

export const LEGEND_ITEMS = [
  { cls: 'ss-legend-dot--success', labelKey: 'legend_free' },
  { cls: 'ss-legend-dot--danger', labelKey: 'legend_occupied' },
  { cls: 'ss-legend-dot--info', labelKey: 'legend_reserved' },
  { cls: 'ss-legend-dot--warning', labelKey: 'legend_expiring_within_7_days' },
  { cls: 'ss-legend-dot--maintenance', labelKey: 'legend_maintenance' },
] as const;

export const SHIFT_BADGE: Record<string, string> = {
  Morning:   'ss-badge ss-badge--primary',
  Afternoon: 'ss-badge ss-badge--warning',
  Evening:   'ss-badge ss-badge--success',
  Night:     'ss-badge ss-badge--purple',
  'Full Day': 'ss-badge ss-badge--info',
};

export type { RegisteredStudentCandidate } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

export const SEAT_SWAP_REASONS = [
  'Student Request (AC cooling preference)',
  'Student Request (Silent / Quiet zone)',
  'Student Request (Girls cabin preference)',
  'Friends studying together (Adjacent pairing)',
  'Power socket / Laptop desk requirement',
  'Disciplinary / Administrative relocation',
  'Other administrative adjustment',
] as const;
