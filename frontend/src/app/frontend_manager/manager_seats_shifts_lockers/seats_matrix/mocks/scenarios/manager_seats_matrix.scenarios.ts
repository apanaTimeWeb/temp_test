import type { SeatData } from '../../types/ManagerSeatsMatrixTypes';

export const MANAGER_SEATS_MATRIX_SCENARIOS = {
  seats: [
    {
      uuid: 'seat-uuid-1',
      id: '1',
      status: 'occupied',
      student: 'Aarav Sharma',
      smartId: 'STU-101',
      shift: 'Morning (6AM–2PM)',
      expiry: '2026-06-01',
      wing: 'AC Hall A',
      studentGender: 'Male',
    },
    {
      uuid: 'seat-uuid-2',
      id: '2',
      status: 'free',
      wing: 'AC Hall A',
    },
  ] satisfies SeatData[],
} as const;
