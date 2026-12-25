// RESPONSIBILITY: Canonical 7 starter WhatsApp templates seeded idempotently for new and existing libraries (S24 #1a).
// FLOW: migration 1796600000152 | write repository seedStarterWhatsappTemplatesIfEmpty

export interface StarterWhatsappTemplateDef {
  readonly templateKey: string;
  readonly title: string;
  readonly category: string;
  readonly icon: string;
  readonly body: string;
  readonly triggerEvent: string;
  readonly dispatchMode: 'AUTO_API_SINGLE' | 'MANUAL_FREE_WEB';
}

export const STARTER_WHATSAPP_TEMPLATES: readonly StarterWhatsappTemplateDef[] = Object.freeze([
  {
    templateKey: 'welcome',
    title: 'Welcome Message',
    category: 'Onboarding',
    icon: '🎉',
    body: 'Welcome to {libraryname}, {name}! Your {planname} membership is active on seat {seat}. Valid until {duedate}.',
    triggerEvent: 'MEMBER_ADMISSION_CREATED',
    dispatchMode: 'AUTO_API_SINGLE',
  },
  {
    templateKey: 'fee_reminder',
    title: 'Fee Reminder',
    category: 'Finance',
    icon: '💰',
    body: 'Hi {name}, your pending fee of {amount} at {libraryname} is due on {duedate}. Please clear it to keep your seat active.',
    triggerEvent: 'FEE_DUE_REMINDER',
    dispatchMode: 'MANUAL_FREE_WEB',
  },
  {
    templateKey: 'renewal',
    title: 'Renewal Alert',
    category: 'Renewals',
    icon: '🔄',
    body: 'Hi {name}, your {planname} plan at {libraryname} expires on {duedate}. Renew early to retain seat {seat}.',
    triggerEvent: 'PLAN_EXPIRING_SOON',
    dispatchMode: 'MANUAL_FREE_WEB',
  },
  {
    templateKey: 'receipt',
    title: 'Payment Receipt',
    category: 'Finance',
    icon: '🧾',
    body: 'Thank you {name}! We received {amount} for your {planname} plan at {libraryname}. Seat: {seat}. Next due: {duedate}.',
    triggerEvent: 'PAYMENT_RECEIVED',
    dispatchMode: 'AUTO_API_SINGLE',
  },
  {
    templateKey: 'notice',
    title: 'Notice Broadcast',
    category: 'Announcements',
    icon: '📢',
    body: 'Important update from {libraryname}: Hello {name}, please check the notice board for the latest library timing or holiday update.',
    triggerEvent: 'NOTICE_PUBLISHED',
    dispatchMode: 'MANUAL_FREE_WEB',
  },
  {
    templateKey: 'absentee',
    title: 'Absentee Parent Alert',
    category: 'Attendance',
    icon: '⏰',
    body: 'Hello from {libraryname}. {name} (Seat {seat}) has not checked in for the scheduled shift today. Please confirm if everything is fine.',
    triggerEvent: 'MEMBER_ABSENT_STREAK',
    dispatchMode: 'MANUAL_FREE_WEB',
  },
  {
    templateKey: 'ptp',
    title: 'PTP Payment Reminder',
    category: 'Finance',
    icon: '📅',
    body: 'Hi {name}, friendly reminder about your promised payment of {amount} at {libraryname} due by {duedate}.',
    triggerEvent: 'PAYMENT_PROMISE_DUE',
    dispatchMode: 'MANUAL_FREE_WEB',
  },
]);
