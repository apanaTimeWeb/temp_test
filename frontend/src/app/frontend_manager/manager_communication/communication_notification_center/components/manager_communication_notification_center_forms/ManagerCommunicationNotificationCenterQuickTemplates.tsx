'use client';

import { CalendarClock, CreditCard, Megaphone, Tag } from 'lucide-react';

export interface NotificationQuickTemplate {
  name: string;
  icon: typeof CreditCard;
  type: 'Due reminder' | 'Membership expiry reminder' | 'Manual member notification';
  channel: 'SMS' | 'WhatsApp' | 'Email';
  text: string;
  badgeStyle: string;
}

export const QUICK_TEMPLATES: NotificationQuickTemplate[] = [
  {
    name: 'Fee Due Reminder',
    icon: CreditCard,
    type: 'Due reminder',
    channel: 'SMS',
    text: 'Dear Student, your monthly library subscription fee is due. Please settle your dues at the reception or via the student app to avoid seat lock.',
    badgeStyle: 'hover:border-warning/40 hover:bg-warning/10 text-warning',
  },
  {
    name: 'Seat Renewal Notice',
    icon: CalendarClock,
    type: 'Membership expiry reminder',
    channel: 'WhatsApp',
    text: 'Hello! Your assigned reading seat reservation expires in 3 days. Renew your membership now to retain your favorite dedicated desk.',
    badgeStyle: 'hover:border-success/40 hover:bg-success/10 text-success',
  },
  {
    name: 'Library Announcement',
    icon: Megaphone,
    type: 'Manual member notification',
    channel: 'Email',
    text: 'Notice to all students: The study hall air conditioning maintenance is scheduled tonight from 11 PM to 2 AM. Study halls will remain open with secondary ventilation.',
    badgeStyle: 'hover:border-info/40 hover:bg-info/10 text-info',
  },
];

export function ManagerCommunicationNotificationCenterQuickTemplates({
  onApplyTemplate,
}: {
  onApplyTemplate: (template: NotificationQuickTemplate) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-micro font-semibold text-secondary flex items-center gap-1">
        <Tag size={11} className="text-warning" />
        <span>Quick templates:</span>
      </span>
      {QUICK_TEMPLATES.map((tmpl) => (
        <button
          key={tmpl.name}
          type="button"
          onClick={() => onApplyTemplate(tmpl)}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border border-border bg-card motion-safe:transition-all cursor-pointer ${tmpl.badgeStyle}`}
          title="Click to fill template"
        >
          <tmpl.icon size={12} />
          <span>{tmpl.name}</span>
        </button>
      ))}
    </div>
  );
}
