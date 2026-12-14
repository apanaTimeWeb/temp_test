export const MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST = [
  {
    id: 'mem-101',
    memberCode: 'LIB-101',
    name: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav@example.com',
    planName: 'Pro',
    status: 'ACTIVE',
    joinDate: '2026-01-01T00:00:00.000Z',
    expiryDate: '2026-12-31T00:00:00.000Z',
    seatNumber: 'A-12',
    shiftName: 'Morning',
  },
  {
    id: 'mem-102',
    memberCode: 'LIB-102',
    name: 'Priya Verma',
    phone: '9811223344',
    email: 'priya@example.com',
    planName: 'Basic',
    status: 'EXPIRED',
    joinDate: '2025-06-01T00:00:00.000Z',
    expiryDate: '2026-01-01T00:00:00.000Z',
    seatNumber: 'B-04',
    shiftName: 'Evening',
  },
] as const;

export const MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED = {
  ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST[0],
  name: 'Aarav Sharma Updated',
} as const;
