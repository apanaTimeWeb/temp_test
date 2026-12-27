'use client';
// RESPONSIBILITY: Printable A4 letterhead noticeboard sheet preview without fabricated helpline numbers.

import { Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationNotificationCenterFlyerPreviewProps {
  branchName: string;
  branchCode: string;
  noticeRefNo: string;
  currentDate: string;
  noticeCategory: string;
  noticeTitle: string;
  noticeSubtitle: string;
  noticeBody: string;
  effectiveDates: string;
  reopenTime: string;
  instructions: string[];
  templateKey: string;
  helplineText?: string;
}

export function ManagerCommunicationNotificationCenterFlyerPreview({
  branchName,
  branchCode,
  noticeRefNo,
  currentDate,
  noticeCategory,
  noticeTitle,
  noticeSubtitle,
  noticeBody,
  effectiveDates,
  reopenTime,
  instructions,
  templateKey,
  helplineText,
}: ManagerCommunicationNotificationCenterFlyerPreviewProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');

  return (
    <div className="lg:col-span-7 flex flex-col items-center print:w-full">
      <div className="w-full flex items-center justify-between mb-2 print:hidden">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
          <Printer size={13} className="text-warning-text" aria-hidden="true" />
          <span>{tUi('flyer_preview_heading')}</span>
        </span>
        <span className="text-xs text-text-secondary font-mono">{tUi('flyer_preview_layout_badge')}</span>
      </div>

      <div
        id="printable-a4-notice-zone"
        className="w-full max-w-md rounded-2xl bg-card text-text-primary p-6 sm:p-7 shadow-dialog border-4 border-border flex flex-col justify-between relative min-h-[580px] print:max-w-none print:shadow-none print:rounded-none"
      >
        <div className="border-b-2 border-border pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-surface text-text-primary border border-border flex items-center justify-center font-bold text-xs shrink-0">
                {branchCode.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-tight text-text-primary truncate">
                  {branchName}
                </h3>
                <p className="text-xs text-text-secondary font-medium">
                  {tUi('flyer_branch_code_label', { code: branchCode })}
                </p>
              </div>
            </div>
            <div className="text-right text-xs font-mono text-text-secondary shrink-0">
              <div>{noticeRefNo}</div>
              <div>{currentDate}</div>
            </div>
          </div>
        </div>

        <div className="my-3 text-center space-y-1.5">
          <div className="inline-block px-3 py-1 rounded-full bg-surface text-text-primary border border-border font-extrabold text-xs uppercase tracking-widest">
            {noticeCategory}
          </div>
          <h2 className="text-base sm:text-lg font-black text-text-primary tracking-tight leading-snug">
            {noticeTitle}
          </h2>
          <p className="text-xs font-semibold text-text-secondary italic">{noticeSubtitle}</p>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-text-primary">
          <p className="p-3 bg-surface border border-border rounded-xl font-medium">{noticeBody}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg border border-border bg-surface">
              <span className="font-bold text-text-primary block">{tUi('flyer_effective_label')}</span>
              <span className="text-text-secondary font-semibold">{effectiveDates}</span>
            </div>
            <div className="p-2.5 rounded-lg border border-border bg-surface">
              <span className="font-bold text-text-primary block">{tUi('flyer_reopen_label')}</span>
              <span className="text-text-secondary font-semibold">{reopenTime}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card space-y-1.5 text-xs">
            <span className="font-bold text-text-primary uppercase tracking-wider block">
              {tUi('flyer_instructions_heading')}
            </span>
            <ul className="space-y-1 text-text-secondary pl-4 list-disc">
              {instructions.map((inst) => (
                <li key={`${templateKey}-${inst}`}>{inst}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t-2 border-border flex items-center justify-between text-xs text-text-secondary gap-3">
          <div className="space-y-0.5">
            <span className="font-bold text-text-primary block">{tUi('flyer_by_order_label')}</span>
            <span>{tUi('flyer_branch_manager_label')}</span>
            {helplineText && <span className="block text-xs text-text-secondary">{helplineText}</span>}
          </div>

          <div className="border-2 border-dashed border-border rounded-lg p-1.5 text-center w-24 h-12 flex flex-col items-center justify-center text-xs font-bold uppercase text-text-secondary shrink-0">
            <span>{tUi('flyer_official_seal')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
