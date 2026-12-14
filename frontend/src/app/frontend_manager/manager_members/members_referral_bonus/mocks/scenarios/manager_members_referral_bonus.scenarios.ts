export const MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST = [
  {
    id: 'ref-101',
    referrer: 'LIB-101 (Aarav Sharma)',
    referred: 'Rohan Mehta',
    date: '2026-04-01',
    status: 'Pending',
    bonus: '100',
    method: 'Fee Adjustment',
  },
] as const;

export const MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO = [
  {
    id: 'mem-101',
    memberCode: 'LIB-101',
    name: 'Aarav Sharma',
    phone: '9876543210',
    seatCode: 'S-01',
    status: 'Active',
  },
] as const;
