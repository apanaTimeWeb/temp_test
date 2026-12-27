'use client';
// RESPONSIBILITY: Accessible localized sidebar selector and customizer form for A4 noticeboard flyers.

import {
  NOTICEBOARD_PRESET_TEMPLATES,
  type NoticeboardTemplate,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerTemplates';
import { MANAGER_NOTIFICATION_CENTER_LIMITS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import { Check, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';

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
  const tUi = useTranslations('manager.manager_notification_center.ui');

  return (
    <div className="lg:col-span-5 space-y-4 print:hidden">
      <div className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
          {tUi('flyer_select_template_heading')}
        </span>
        <div className="space-y-2">
          {NOTICEBOARD_PRESET_TEMPLATES.map((tmpl) => {
            const isSelected = selectedTemplateId === tmpl.id;
            return (
              <button
                key={tmpl.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTemplate(tmpl)}
                className={`w-full min-h-11 p-3 rounded-xl border text-left motion-safe:transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-warning-bg border-warning text-text-primary'
                    : 'bg-card border-border hover:bg-surface-hover text-text-secondary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${tmpl.badgeColor}`}
                  >
                    {tmpl.category.split('/')[0].trim()}
                  </span>
                  {isSelected && <Check size={14} className="text-warning-text" aria-hidden="true" />}
                </div>
                <h4 className="text-xs font-bold text-text-primary">{tmpl.title.split('/')[0].trim()}</h4>
                <p className="text-xs text-text-secondary truncate mt-0.5">{tmpl.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <button
          type="button"
          onClick={onToggleCustomizing}
          aria-expanded={isCustomizing}
          className="w-full min-h-11 text-xs font-semibold px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary flex items-center justify-between cursor-pointer"
        >
          <span>{isCustomizing ? tUi('flyer_hide_customizer') : tUi('flyer_edit_customizer')}</span>
          <span className="text-xs text-warning-text font-bold">
            {isCustomizing ? tUi('close') : tUi('flyer_customize_badge')}
          </span>
        </button>

        {isCustomizing && (
          <div className="space-y-2.5 mt-2.5 p-3 rounded-xl bg-surface border border-border text-xs">
            <div>
              <label htmlFor="flyer-notice-title" className="font-semibold block mb-1 text-text-primary">
                {tUi('flyer_field_title')}
              </label>
              <input
                id="flyer-notice-title"
                name="flyerNoticeTitle"
                maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.FLYER_FIELD_MAX}
                type="text"
                value={noticeTitle}
                onChange={(e) => onNoticeTitleChange(e.target.value)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs"
              />
            </div>
            <div>
              <label htmlFor="flyer-notice-category" className="font-semibold block mb-1 text-text-primary">
                {tUi('flyer_field_category')}
              </label>
              <input
                id="flyer-notice-category"
                name="flyerNoticeCategory"
                maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.FLYER_FIELD_MAX}
                type="text"
                value={noticeCategory}
                onChange={(e) => onNoticeCategoryChange(e.target.value)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs"
              />
            </div>
            <div>
              <label htmlFor="flyer-effective-dates" className="font-semibold block mb-1 text-text-primary">
                {tUi('flyer_field_dates')}
              </label>
              <input
                id="flyer-effective-dates"
                name="flyerEffectiveDates"
                maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.FLYER_FIELD_MAX}
                type="text"
                value={effectiveDates}
                onChange={(e) => onEffectiveDatesChange(e.target.value)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs"
              />
            </div>
            <div>
              <label htmlFor="flyer-reopen-time" className="font-semibold block mb-1 text-text-primary">
                {tUi('flyer_field_reopen')}
              </label>
              <input
                id="flyer-reopen-time"
                name="flyerReopenTime"
                maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.FLYER_FIELD_MAX}
                type="text"
                value={reopenTime}
                onChange={(e) => onReopenTimeChange(e.target.value)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs"
              />
            </div>
            <div>
              <label htmlFor="flyer-notice-body" className="font-semibold block mb-1 text-text-primary">
                {tUi('flyer_field_body')}
              </label>
              <textarea
                id="flyer-notice-body"
                name="flyerNoticeBody"
                maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.FLYER_BODY_MAX}
                rows={3}
                value={noticeBody}
                onChange={(e) => onNoticeBodyChange(e.target.value)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary outline-none focus:border-border-focus text-xs resize-none"
              />
            </div>
          </div>
        )}
      </div>

      <div className="p-3 rounded-xl bg-warning-bg border border-warning text-xs text-warning-text flex items-start gap-2">
        <Tag size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">{tUi('flyer_tip')}</p>
      </div>
    </div>
  );
}
