export const MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO = [
  {
    id: 'grp-101',
    batchId: 'GRP-101',
    groupName: 'UPSC Morning Study Group',
    createdAt: '2026-04-01T00:00:00.000Z',
    memberCount: 4,
    shiftName: 'Morning Shift',
    status: 'ACTIVE',
  },
] as const;

export const MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO = {
  branchId: 'branch-main-001',
  plans: [{ id: 'plan-1m', name: '1 Month', priceMinor: 150000 }],
  shifts: [{ id: 'shift-m', name: 'Morning Shift' }],
  availableSeats: [
    { id: 'seat-1', seatCode: 'S-01', status: 'FREE' },
    { id: 'seat-2', seatCode: 'S-02', status: 'FREE' },
  ],
} as const;
