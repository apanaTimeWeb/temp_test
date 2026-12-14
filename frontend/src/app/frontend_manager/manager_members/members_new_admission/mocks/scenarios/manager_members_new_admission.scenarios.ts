export const MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO = {
  branchId: 'branch-main-001',
} as const;

export const MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO = {
  plans: [
    { id: 'plan-1m', name: '1 Month (Monthly)', priceMinor: 150000, durationDays: 30 },
  ],
  shifts: [
    { id: 'shift-morning', name: 'Morning Shift' },
  ],
  availableSeats: [
    { id: 'seat-a1', seatCode: 'S-01' },
  ],
  availableLockers: [
    { id: 'locker-l1', lockerCode: 'L-01' },
  ],
} as const;

export const MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO = {
  id: 'mem-new-101',
  smartId: 'LIB-101',
  memberCode: 'LIB-101',
} as const;
