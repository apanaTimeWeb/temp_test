import { escapeSeatGapCsvCell } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportCsv';
import { SeatGapDomainError, resolveSeatGapErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportErrorHelpers';
import {
  buildRetargetWhatsAppMessage,
  filterGapRowsByTimeHorizon,
  formatSeatGapMinorInr,
  maskSeatGapPhone,
  matchesShiftBucket,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import type { GapRow, MatchingLead } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { describe, expect, it } from 'vitest';

const ROW: GapRow = { seatNo: 'A-1', shift: 'Morning', floor: '1st Floor', lastOccupied: '2026-04-12', gapDays: 10, revenueLoss: 50000, status: 'vacant' };
const LEAD: MatchingLead = { id: 'l-1', name: 'Test User', phone: '+91 98765 11223', inquiryDate: '2026-04-10', preferredShift: 'Morning', preferredFloor: '1st', budget: '₹1,000', intent: 'Hot' };

describe('ManagerAccountsSeatGapReport helpers & CSV safety', () => {
  it('places CSV formula-escape apostrophe INSIDE quotes', () => {
    expect(escapeSeatGapCsvCell('=CMD()')).toBe('"\'=CMD()"');
    expect(escapeSeatGapCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(escapeSeatGapCsvCell('-50')).toBe('"\'-50"');
    expect(escapeSeatGapCsvCell('@SUM("a")')).toBe('"\'@SUM(""a"")"');
    expect(escapeSeatGapCsvCell('Seat "A1"')).toBe('"Seat ""A1"""');
  });

  it('masks personal phone numbers preserving only last 4 digits', () => {
    expect(maskSeatGapPhone('+91 98765 11223')).toBe('••••••1223');
    expect(maskSeatGapPhone('')).toBe('—');
  });

  it('does not embed hardcoded Central Study Hub demo brand in offer message', () => {
    const msg = buildRetargetWhatsAppMessage(ROW, LEAD, 'early_bird');
    expect(msg).not.toContain('Central Study Hub');
    expect(msg).toContain('Special ₹100 instant registration waiver');
  });

  it('filters custom date horizons and maps domain errors safely', () => {
    expect(filterGapRowsByTimeHorizon([ROW], 'custom', '2026-04-10', '2026-04-15')).toHaveLength(1);
    expect(filterGapRowsByTimeHorizon([ROW], 'custom', '2026-04-13', '2026-04-15')).toHaveLength(0);
    const t = (k: string) => `t:${k}`;
    expect(resolveSeatGapErrorMessage(new SeatGapDomainError('UNAUTHORIZED', 401), t)).toBe('t:UNAUTHORIZED');
    expect(resolveSeatGapErrorMessage(new SeatGapDomainError('TIMEOUT', 0), t)).toBe('t:TIMEOUT');
    expect(resolveSeatGapErrorMessage(new SeatGapDomainError('ACCOUNTING.SEAT_GAP.SEAT_OCCUPIED', 409), t)).toBe('t:SEAT_OCCUPIED');
    expect(resolveSeatGapErrorMessage(new SeatGapDomainError('ACCOUNTING.SEAT_GAP.NOT_FOUND', 404), t)).toBe('t:NOT_FOUND');
    expect(resolveSeatGapErrorMessage(new SeatGapDomainError('ACCOUNTING.SEAT_GAP.DB_UNAVAILABLE', 503), t)).toBe('t:DB_UNAVAILABLE');
    expect(resolveSeatGapErrorMessage(new SeatGapDomainError('IDEMPOTENCY.KEY_CONFLICT', 409), t)).toBe('t:CONFLICT');
    expect(resolveSeatGapErrorMessage(new Error('DB internal leak'), t)).toBe('t:GENERIC_BODY');
  });

  it('matches live database shift names cleanly in shift filter tabs', () => {
    expect(matchesShiftBucket('Morning Shift', 'Morning')).toBe(true);
    expect(matchesShiftBucket('Night Shift E2E', 'Night')).toBe(true);
    expect(matchesShiftBucket('Evening Shift', 'Morning')).toBe(false);
    expect(matchesShiftBucket('Evening Shift', 'all')).toBe(true);
  });

  it('preserves exact decimals in minor-unit formatting and excludes non-ISO dates from concrete date filters', () => {
    expect(formatSeatGapMinorInr(123450, 'INR')).toBe('₹1,234.50');
    expect(formatSeatGapMinorInr(120000, 'INR')).toBe('₹1,200');
    const ratioRow: GapRow = { ...ROW, lastOccupied: '12/20 (60%)' };
    expect(filterGapRowsByTimeHorizon([ratioRow], 'all', '', '')).toHaveLength(1);
    expect(filterGapRowsByTimeHorizon([ratioRow], 'custom', '2026-04-01', '2026-04-30')).toHaveLength(0);
  });
});
