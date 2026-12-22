import type { ManagerSeatsHistoryRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/types/ManagerSeatsHistoryTypes';

export const MANAGER_SEATS_HISTORY_SCENARIOS = {
  history: [
    {
      seatNo: 'A-12',
      studentName: 'Aarav Sharma',
      smartId: 'STU-101',
      shift: 'Morning (6AM–2PM)',
      occupiedFrom: '2026-01-10',
      occupiedTill: '2026-04-10',
      duration: '90 days',
      reason: 'Admission',
      status: 'Active',
    },
    {
      seatNo: 'B-04',
      studentName: 'Priya Verma',
      smartId: 'STU-102',
      shift: 'Afternoon (2PM–9PM)',
      occupiedFrom: '2025-11-01',
      occupiedTill: '2026-02-01',
      duration: '92 days',
      reason: 'Shift Change',
      status: 'Expired',
    },
  ] satisfies ManagerSeatsHistoryRow[],
} as const;
