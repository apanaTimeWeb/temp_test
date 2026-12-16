'use client';

import { CalendarClock, CreditCard, Megaphone, Tag } from 'lucide-react';

export interface NotificationQuickTemplate {
  id: string;
  name: string;
  iconKey?: 'fee' | 'renewal' | 'announcement';
  type: 'Due reminder' | 'Membership expiry reminder' | 'Manual member notification';
  channel: 'SMS' | 'WhatsApp' | 'Email';
  text: string;
  badgeStyle: string;
}

const TEMPLATE_ICONS = {
  fee: CreditCard,
  renewal: CalendarClock,
  announcement: Megaphone,
} as const;

export function ManagerCommunicationNotificationCenterQuickTemplates({
  templates,
  isLoading = false,
  onApplyTemplate,
}: {
  templates: readonly NotificationQuickTemplate[];
  isLoading?: boolean;
  onApplyTemplate: (template: NotificationQuickTemplate) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-micro font-semibold text-text-secondary flex items-center gap-1">
        <Tag size={11} className="text-warning" />
        <span>Quick templates:</span>
      </span>
      {isLoading ? (
        <span className="text-xs text-text-secondary">Loading templates...</span>
      ) : templates.length === 0 ? (
        <span className="text-xs text-text-secondary">No saved templates yet</span>
      ) : (
        templates.map((tmpl) => {
          const IconComponent = TEMPLATE_ICONS[tmpl.iconKey ?? 'announcement'];
          return (
            <button
              key={tmpl.id}
              type="button"
              onClick={() => onApplyTemplate(tmpl)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border border-border bg-card motion-safe:transition-all cursor-pointer ${tmpl.badgeStyle}`}
              title="Click to fill template"
            >
              <IconComponent size={12} />
              <span>{tmpl.name}</span>
            </button>
          );
        })
      )}
    </div>
  );
}
