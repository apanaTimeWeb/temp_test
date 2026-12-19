'use client';
// RESPONSIBILITY: Localized quick template picker chips for notification draft composition.

import type { NotificationQuickTemplate } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { CalendarClock, CreditCard, Megaphone, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';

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
  const tUi = useTranslations('manager.manager_notification_center.ui');

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs font-semibold text-text-secondary flex items-center gap-1">
        <Tag size={12} className="text-warning-text" aria-hidden="true" />
        <span>{tUi('quick_templates_label')}</span>
      </span>
      {isLoading ? (
        <span className="text-xs text-text-secondary">{tUi('loading_templates')}</span>
      ) : templates.length === 0 ? (
        <span className="text-xs text-text-secondary">{tUi('no_saved_templates')}</span>
      ) : (
        templates.map((tmpl) => {
          const IconComponent = TEMPLATE_ICONS[tmpl.iconKey ?? 'announcement'];
          return (
            <button
              key={tmpl.id}
              type="button"
              onClick={() => onApplyTemplate(tmpl)}
              className={`inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3 rounded-lg border border-border bg-card motion-safe:transition-colors cursor-pointer ${tmpl.badgeStyle}`}
              title={tUi('apply_template_title')}
            >
              <IconComponent size={13} aria-hidden="true" />
              <span>{tmpl.name}</span>
            </button>
          );
        })
      )}
    </div>
  );
}
