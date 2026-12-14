export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS = {
  empty: [],
  notifications: [
    {
      id: 'notif-1',
      title: 'Fee Reminder Batch',
      message: 'Sent 12 fee reminders via WhatsApp.',
      category: 'admissions',
      isRead: false,
      createdAt: '2026-04-12T09:00:00.000Z',
    },
  ],
  members: [
    {
      id: 'mem-1',
      memberCode: 'LIB-1001',
      name: 'Aarav Sharma',
      phone: '9876500001',
      seatCode: 'A-10',
      status: 'Active',
    },
  ],
} as const;
