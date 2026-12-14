'use client';

import { Printer } from 'lucide-react';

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
}

/** Printable A4 letterhead noticeboard sheet preview. */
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
}: ManagerCommunicationNotificationCenterFlyerPreviewProps) {
  return (
    <div className="lg:col-span-7 flex flex-col items-center">
      <div className="w-full flex items-center justify-between mb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
          <Printer size={13} className="text-warning" />
          <span>A4 Physical Notice Preview</span>
        </span>
        <span className="text-micro text-text-secondary font-mono">Standard A4 Sheet Layout</span>
      </div>

      <div
        id="printable-a4-notice-zone"
        className="w-full max-w-md rounded-2xl bg-card text-text-primary p-6 sm:p-7 shadow-2xl border-4 border-border flex flex-col justify-between relative min-h-[580px]"
      >
        <div className="border-b-2 border-border pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-surface text-text-primary border border-border flex items-center justify-center font-bold text-xs">
                LO
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-tight text-text-primary">
                  {branchName}
                </h3>
                <p className="text-micro text-text-secondary font-medium">
                  Authorized Self-Study &amp; Knowledge Center • Code: {branchCode}
                </p>
              </div>
            </div>
            <div className="text-right text-micro font-mono text-text-secondary">
              <div>Ref: {noticeRefNo}</div>
              <div>Date: {currentDate}</div>
            </div>
          </div>
        </div>

        <div className="my-3 text-center space-y-1.5">
          <div className="inline-block px-3 py-1 rounded-full bg-surface text-text-primary border border-border font-extrabold text-micro uppercase tracking-widest shadow-xs">
            {noticeCategory}
          </div>
          <h2 className="text-base sm:text-lg font-black text-text-primary tracking-tight leading-snug">
            {noticeTitle}
          </h2>
          <p className="text-micro font-semibold text-text-secondary italic">{noticeSubtitle}</p>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-text-primary">
          <p className="p-3 bg-surface border border-border rounded-xl font-medium">{noticeBody}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-micro">
            <div className="p-2.5 rounded-lg border border-border bg-surface-highlight">
              <span className="font-bold text-text-primary block">📅 प्रभावी अवधि:</span>
              <span className="text-text-secondary font-semibold">{effectiveDates}</span>
            </div>
            <div className="p-2.5 rounded-lg border border-border bg-surface-highlight">
              <span className="font-bold text-text-primary block">⏰ पुनः संचालन:</span>
              <span className="text-text-secondary font-semibold">{reopenTime}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card space-y-1.5 text-micro">
            <span className="font-bold text-text-primary uppercase tracking-wider block text-micro">
              छात्रों हेतु आवश्यक दिशा-निर्देश:
            </span>
            <ul className="space-y-1 text-text-secondary pl-4 list-disc">
              {instructions.map((inst) => (
                <li key={`${templateKey}-${inst}`}>{inst}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t-2 border-border flex items-center justify-between text-micro text-text-secondary">
          <div className="space-y-0.5">
            <span className="font-bold text-text-primary block">आदेशानुसार / By Order:</span>
            <span>शाखा प्रबंधक (Branch Manager)</span>
            <span className="block text-micro text-text-secondary">Helpline: +91 9876543210</span>
          </div>

          <div className="border-2 border-dashed border-border rounded-lg p-1.5 text-center w-24 h-12 flex flex-col items-center justify-center text-micro font-bold uppercase text-text-secondary">
            <span>CENTRAL LIBRARY</span>
            <span>OFFICIAL SEAL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
