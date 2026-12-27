'use client';
// RESPONSIBILITY: Localized template list sidebar selector with semantic tokens and accessible pressed states.

import { resolveDispatchBadgeKeys } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesConfig';
import type {
  Template,
  TemplateMeta,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationWhatsappTemplatesSidebarProps {
  templates: Template[];
  activeId: string;
  setActiveId: (id: string) => void;
  templateConfigs: Record<string, TemplateMeta>;
  templateLabel: (t: Template) => string;
}

export function ManagerCommunicationWhatsappTemplatesSidebar({
  templates,
  activeId,
  setActiveId,
  templateConfigs,
  templateLabel,
}: ManagerCommunicationWhatsappTemplatesSidebarProps) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');

  return (
    <div className="lg:col-span-4 xl:col-span-4 space-y-3" data-testid="manager_whatsapp_templates-sidebar">
      <div className="flex items-center justify-between px-1 gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          {tUi('trigger_conditions_heading', { count: templates.length })}
        </span>
        <span className="text-xs text-text-secondary">{tUi('select_to_customize')}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
        {templates.map((t) => {
          const config = templateConfigs[t.templateKey ?? t.id] || templateConfigs.welcome;
          const dispatchKeys = resolveDispatchBadgeKeys(t.dispatchChannel);
          const dispatchMeta = { tag: tUi(dispatchKeys.tagKey), desc: tUi(dispatchKeys.descKey) };
          const isActive = activeId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`manager_whatsapp_templates-sidebar-item-${t.templateKey ?? t.id}`}
              onClick={() => setActiveId(t.id)}
              aria-pressed={isActive}
              className={`w-full min-h-11 p-3 sm:p-3.5 rounded-xl text-left motion-safe:transition-colors cursor-pointer flex items-center justify-between border ${
                isActive
                  ? `bg-surface ${config.accentBorder} shadow-card ring-1 ${config.ring}`
                  : 'bg-card border-border hover:bg-surface-hover hover:border-border-focus'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${config.iconBox}`}>
                  {config.icon}
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-bold truncate block text-text-primary">
                    {templateLabel(t)}
                  </span>
                  <p className="text-xs text-text-secondary truncate mt-0.5">{dispatchMeta.desc}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${config.badge}`}>
                  {dispatchMeta.tag}
                </span>
                <ChevronRight
                  size={14}
                  aria-hidden="true"
                  className={isActive ? 'text-text-primary' : 'text-text-secondary'}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
