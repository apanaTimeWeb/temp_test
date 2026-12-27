'use client';
// RESPONSIBILITY: Module-local M8 Messaging Hub sub-navigation bar for S34 WhatsApp Templates.

import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import { Bell, FileText, MessageSquareText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const HUB_ITEMS = [
  { key: 'inbox', href: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES.notificationCenter, labelKey: 'hub_tab_inbox_notices', icon: Bell, testId: 'manager_whatsapp_templates-hub-link-inbox', active: false },
  { key: 'whatsapp-logs', href: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES.whatsappLogs, labelKey: 'hub_tab_whatsapp_logs', icon: MessageSquareText, testId: 'manager_whatsapp_templates-hub-link-whatsapp-logs', active: false },
  { key: 'templates', href: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES.root, labelKey: 'hub_tab_templates', icon: FileText, testId: 'manager_whatsapp_templates-hub-link-templates', active: true },
] as const;

export function ManagerCommunicationWhatsappTemplatesHubNav() {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');

  return (
    <nav
      aria-label={tUi('messaging_hub_nav_label')}
      data-testid="manager_whatsapp_templates-hub-nav"
      className="flex items-center gap-2 overflow-x-auto p-1 -m-1"
    >
      {HUB_ITEMS.map(({ key, href, labelKey, icon: Icon, testId, active }) => (
        <Link
          key={key}
          href={href}
          aria-current={active ? 'page' : undefined}
          data-testid={testId}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
            active
              ? 'bg-primary text-on-primary border-primary shadow-card'
              : 'bg-card border-border text-text-secondary hover:bg-surface-hover hover:text-text-primary'
          }`}
        >
          <Icon size={16} aria-hidden="true" />
          <span>{tUi(labelKey)}</span>
        </Link>
      ))}
    </nav>
  );
}
