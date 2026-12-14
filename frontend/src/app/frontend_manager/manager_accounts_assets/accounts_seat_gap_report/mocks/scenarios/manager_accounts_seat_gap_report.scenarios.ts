import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

export const MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS = {
  empty: [] as GapRow[],
  populated: [
    {
      seatNo: 'A-12',
      shift: 'Morning',
      floor: '1st Floor',
      lastOccupied: '2026-04-01',
      gapDays: 11,
      revenueLoss: 1200,
      status: 'vacant',
    },
  ] satisfies GapRow[],
  enquiries: [
    {
      id: 'enq-1',
      name: 'Aarav Sharma',
      phone: '9876500001',
      preferredShift: 'Morning',
      preferredFloor: '1st Floor',
      budget: '₹1,200',
      status: 'FOLLOW_UP',
      enquiryDate: '2026-04-10',
    },
  ],
} as const;
