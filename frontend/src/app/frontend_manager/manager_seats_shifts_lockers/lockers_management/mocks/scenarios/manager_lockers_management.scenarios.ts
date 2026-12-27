import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';

export const MANAGER_LOCKERS_MANAGEMENT_SCENARIOS = {
  lockers: [
    {
      id: 'L-01',
      lockerId: 'L-01',
      status: 'Occupied',
      assignedTo: 'Aarav Sharma',
      studentId: 'STU-101',
      assignedSince: '2026-03-01',
      keyNumber: 'K-01',
      expiryDate: '2026-06-01',
      seatNo: 'A-12',
    },
    {
      id: 'L-02',
      lockerId: 'L-02',
      status: 'Free',
      assignedTo: '',
      studentId: '',
      assignedSince: '',
    },
  ] satisfies Locker[],
} as const;
