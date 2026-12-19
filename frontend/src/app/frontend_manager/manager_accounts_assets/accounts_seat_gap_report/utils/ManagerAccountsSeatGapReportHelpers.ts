// RESPONSIBILITY: Pure currency, date, phone-masking, horizon filter, and offer message helpers.
import {
  MANAGER_SEAT_GAP_LIMITS,
  type ManagerSeatGapTimeHorizon,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

const INR_RUPEES_FORMATTER = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const MS_PER_DAY = 86_400_000;

export function formatSeatGapInrRupees(rupees: number): string {
  return INR_RUPEES_FORMATTER.format(rupees);
}

export function formatSeatGapMinorInr(minorAmount: number): string {
  return formatSeatGapInrRupees(Math.round(minorAmount / 100));
}

export function formatSeatGapDailyRate(): string {
  return `${INR_RUPEES_FORMATTER.format(MANAGER_SEAT_GAP_LIMITS.DEFAULT_DAILY_RATE_RUPEES)}.00/day`;
}

/** Masks personal phone numbers in UI cards while preserving last 4 digits for recognition. */
export function maskSeatGapPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return phone ? '••••' : '—';
  return `••••••${digits.slice(-4)}`;
}

export function formatKnownIsoCalendarDate(value: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return value;
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

export function filterGapRowsByTimeHorizon(
  gapList: GapRow[],
  timeHorizon: ManagerSeatGapTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): GapRow[] {
  if (timeHorizon === 'all') return gapList;
  const now = new Date();
  return gapList.filter((r) => {
    const recDate = new Date(r.lastOccupied);
    if (Number.isNaN(recDate.getTime())) return true;
    const dateStr = recDate.toISOString().slice(0, 10);
    if (timeHorizon === 'today') return dateStr === now.toISOString().slice(0, 10);
    if (timeHorizon === 'this_week') {
      const diffDays = (now.getTime() - recDate.getTime()) / MS_PER_DAY;
      return diffDays >= 0 && diffDays <= 7;
    }
    if (timeHorizon === 'this_month') return recDate.getFullYear() === now.getFullYear() && recDate.getMonth() === now.getMonth();
    if (timeHorizon === 'custom') {
      if (customStartDate && dateStr < customStartDate) return false;
      if (customEndDate && dateStr > customEndDate) return false;
    }
    return true;
  });
}

export function buildRetargetWhatsAppMessage(
  seat: GapRow,
  activeLead: MatchingLead,
  selectedOfferType: string,
  libraryName?: string,
): string {
  const brand = libraryName?.trim() || 'our study library';
  let discountText = `Special ${INR_RUPEES_FORMATTER.format(MANAGER_SEAT_GAP_LIMITS.EARLY_BIRD_WAIVER_RUPEES)} instant registration waiver if claimed today!`;
  if (selectedOfferType === 'trial') {
    discountText = 'Complimentary 2-Day free study trial pass included!';
  } else if (selectedOfferType === 'percent') {
    discountText = 'Flat 10% discount on your first monthly admission!';
  } else if (selectedOfferType === 'immediate') {
    discountText = 'Priority reservation holding valid until 6 PM today!';
  }
  return (
    `Hello ${activeLead.name}!\n\n` +
    `Good news from ${brand}: A seat matching your inquiry is now available.\n\n` +
    `Seat Details:\n` +
    `- Seat Number: ${seat.seatNo}\n` +
    `- Floor: ${seat.floor || '—'}\n` +
    `- Shift: ${seat.shift || '—'}\n\n` +
    `Offer: ${discountText}\n\n` +
    `Reply YES or visit the front desk to reserve your seat.`
  );
}
