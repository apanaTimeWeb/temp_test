'use client';

import {
  NOTICEBOARD_PRESET_TEMPLATES,
  type NoticeboardTemplate,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerTemplates';
import { Check, Tag } from 'lucide-react';

interface ManagerCommunicationNotificationCenterFlyerSidebarProps {
  selectedTemplateId: string;
  onSelectTemplate: (tmpl: NoticeboardTemplate) => void;
  isCustomizing: boolean;
  onToggleCustomizing: () => void;
  noticeTitle: string;
  onNoticeTitleChange: (val: string) => void;
  noticeCategory: string;
  onNoticeCategoryChange: (val: string) => void;
  effectiveDates: string;
  onEffectiveDatesChange: (val: string) => void;
  reopenTime: string;
  onReopenTimeChange: (val: string) => void;
  noticeBody: string;
  onNoticeBodyChange: (val: string) => void;
}

export function ManagerCommunicationNotificationCenterFlyerSidebar({
  selectedTemplateId,
  onSelectTemplate,
  isCustomizing,
  onToggleCustomizing,
  noticeTitle,
  onNoticeTitleChange,
  noticeCategory,
  onNoticeCategoryChange,
  effectiveDates,
  onEffectiveDatesChange,
  reopenTime,
  onReopenTimeChange,
  noticeBody,
  onNoticeBodyChange,
}: ManagerCommunicationNotificationCenterFlyerSidebarProps) {
  return (
    <div className="lg:col-span-5 space-y-4">
      <div className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
          1. Select Official Notice Template
        </span>
        <div className="space-y-2">
          {NOTICEBOARD_PRESET_TEMPLATES.map((tmpl) => {
            const isSelected = selectedTemplateId === tmpl.id;
            return (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => onSelectTemplate(tmpl)}
                className={`w-full p-3 rounded-xl border text-left motion-safe:transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-warning-bg border-warning text-text-primary shadow-xs'
                    : 'bg-card border-border hover:bg-surface-hover text-text-secondary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-micro font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${tmpl.badgeColor}`}>
                    {tmpl.category.split('/')[0].trim()}
                  </span>
                  {isSelected && <Check size={14} className="text-warning" />}
                </div>
                <h4 className="text-xs font-bold text-text-primary">{tmpl.title.split('/')[0].trim()}</h4>
                <p className="text-micro text-text-secondary truncate mt-0.5">{tmpl.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <button
          type="button"
          onClick={onToggleCustomizing}
          className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary flex items-center justify-between cursor-pointer"
        >
          <span>{isCustomizing ? 'Hide Customizer' : 'Edit Notice Text & Dates'}</span>
          <span className="text-micro text-warning font-bold">{isCustomizing ? 'Close' : 'Customize'}</span>
        </button>

        {isCustomizing && (
          <div className="space-y-2.5 mt-2.5 p-3 rounded-xl bg-surface border border-border text-xs">
            <div>
              <label className="font-semibold block mb-1">Notice Title</label>
              <input maxLength={100} type="text" value={noticeTitle} onChange={(e) => onNoticeTitleChange(e.target.value)} className="mgr-input text-xs w-full" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Notice Category Badge</label>
              <input maxLength={100} type="text" value={noticeCategory} onChange={(e) => onNoticeCategoryChange(e.target.value)} className="mgr-input text-xs w-full" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Effective Dates / अवधि</label>
              <input maxLength={100} type="text" value={effectiveDates} onChange={(e) => onEffectiveDatesChange(e.target.value)} className="mgr-input text-xs w-full" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Reopen Time / पुनः संचालन</label>
              <input maxLength={100} type="text" value={reopenTime} onChange={(e) => onReopenTimeChange(e.target.value)} className="mgr-input text-xs w-full" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Main Notice Description</label>
              <textarea maxLength={1000} rows={3} value={noticeBody} onChange={(e) => onNoticeBodyChange(e.target.value)} className="mgr-input text-xs w-full resize-none" />
            </div>
          </div>
        )}
      </div>

      <div className="p-3 rounded-xl bg-warning-bg border border-warning text-xs text-warning flex items-start gap-2">
        <Tag size={15} className="text-warning shrink-0 mt-0.5" />
        <p className="text-micro leading-relaxed">
          <strong>Noticeboard Tip:</strong> Word में टाइप करने की आवश्यकता नहीं है। &apos;Print A4 Flyer&apos; दबाकर सीधे प्रिंटर से निकालें और लाइब्रेरी के मुख्य द्वार अथवा नोटिस बोर्ड पर लगाएं।
        </p>
      </div>
    </div>
  );
}
