// RESPONSIBILITY: Pure complaint KPI stats, filtering, date formatting, PII masking, and safe WhatsApp URL builders.

import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

export function computeComplaintStats(allComplaints: ManagerCommunicationComplaintsComplaint[]) {
  const total = allComplaints.length;
  const openCount = allComplaints.filter((c) => c.status === 'Open').length;
  const inProgressCount = allComplaints.filter((c) => c.status === 'In-Progress').length;
  const resolvedCount = allComplaints.filter((c) => c.status === 'Resolved').length;
  const resolutionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;
  return { total, openCount, inProgressCount, resolvedCount, resolutionRate };
}

const CATEGORY_FILTER_KEYWORDS: Readonly<Record<string, readonly string[]>> = {
  ac: ['ac', 'air conditioning', 'cooling'],
  wifi: ['wifi', 'wi-fi', 'internet', 'connectivity'],
  noise: ['noise', 'disturbance'],
  cleanliness: ['cleanliness', 'sanitation', 'hygiene'],
  facility: ['facilit', 'locker', 'seat', 'chair', 'operational'],
  lighting: ['light', 'electrical', 'power', 'socket'],
};

function matchesComplaintCategory(
  complaint: ManagerCommunicationComplaintsComplaint,
  filterValue: string,
): boolean {
  const filterKey = filterValue.trim().toLowerCase();
  if (filterKey === 'all' || !filterKey) return true;
  const normalizedCategory = (complaint.category ?? '').trim().toLowerCase();
  if (!normalizedCategory) {
    // Legacy rows without a persisted category fall back to subject/description matching.
    const keywords = CATEGORY_FILTER_KEYWORDS[filterKey] ?? [filterKey];
    const haystack = `${complaint.title} ${complaint.description}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw));
  }
  if (normalizedCategory === filterKey) return true;
  const keywords = CATEGORY_FILTER_KEYWORDS[filterKey];
  if (keywords) return keywords.some((kw) => normalizedCategory.includes(kw));
  return normalizedCategory.includes(filterKey);
}

export function filterComplaintsList(
  allComplaints: ManagerCommunicationComplaintsComplaint[],
  tab: ManagerCommunicationComplaintsComplaintStatus | 'All',
  categoryFilter: string,
  searchQuery: string,
): ManagerCommunicationComplaintsComplaint[] {
  const q = searchQuery.trim().toLowerCase();
  const base = tab === 'All' ? allComplaints : allComplaints.filter((c) => c.status === tab);
  return base.filter((c) => {
    const matchCat = matchesComplaintCategory(c, categoryFilter);
    const matchQ =
      !q ||
      c.title.toLowerCase().includes(q) ||
      (c.student && c.student.toLowerCase().includes(q)) ||
      (c.seatTag && c.seatTag.toLowerCase().includes(q)) ||
      (c.category && c.category.toLowerCase().includes(q)) ||
      c.description.toLowerCase().includes(q) ||
      (c.resolvedBy && c.resolvedBy.toLowerCase().includes(q));
    return matchCat && matchQ;
  });
}

export function formatComplaintCalendarDate(value: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return value;
  const safeLocale = locale.toLowerCase().startsWith('hi') ? 'hi-IN' : 'en-US';
  return new Intl.DateTimeFormat(safeLocale, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

export function maskComplaintPhone(phone?: string | null): string {
  if (!phone) return '';
  if (phone.includes('•')) return phone;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function buildSafeComplaintWhatsAppUrl(
  phone: string | null | undefined,
  text: string,
  defaultCountryCode?: string,
): string | null {
  let digits = (phone ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 10 || digits.length > 15) return null;
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  const normalized = digits.length === 10 && cc ? `${cc}${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
